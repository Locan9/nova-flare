const outfits = [
  ["tshirt", "jeans"],
  ["tshirt", "sweatpants"],
  ["tshirt", "shorts"],
  ["hoodie", "jeans"],
  ["hoodie", "sweatpants"],
  ["casual shirt", "jeans"],
  ["casual shirt", "pants"],
  ["light jacket", "casual shirt", "jeans"],
  ["light jacket", "casual shirt", "sweatpants"],
  ["light jacket", "hoodie", "sweatpants"],
  ["light jacket", "hoodie", "jeans"]
];

const allColors = [
  "light green", "dark green",
  "light blue", "dark blue",
  "light yellow", "dark yellow",
  "black", "white",
  "light red", "dark red",
  "light orange", "dark orange",
  "light purple", "dark purple",
  "light brown", "dark brown",
  "silver"
];

const colorMatch = {
  "black": allColors,
  "white": allColors,
  "light blue": ["white", "black", "dark blue", "light brown", "silver"],
  "dark blue": ["white", "light blue", "black", "dark brown", "silver"],
  "light green": ["white", "black", "light brown"],
  "dark green": ["white", "black", "dark brown"],
  "light red": ["white", "black", "light blue"],
  "dark red": ["white", "black", "dark blue"],
  "light yellow": ["black", "white", "dark blue"],
  "dark yellow": ["black", "dark brown"],
  "light orange": ["white", "dark blue"],
  "dark orange": ["black", "dark brown"],
  "light purple": ["white", "black", "light blue"],
  "dark purple": ["white", "black"],
  "light brown": ["white", "black", "light green"],
  "dark brown": ["white", "light blue", "black"],
  "silver": ["black", "white", "light blue", "dark blue"]
};

function colorsMatch(c1, c2) {
  return (
    (colorMatch[c1] && colorMatch[c1].includes(c2)) ||
    (colorMatch[c2] && colorMatch[c2].includes(c1))
  );
}

function buildWardrobeFromDb(dbItems) {
  const ownedItems = [];
  const itemColors = {};

  for (const row of dbItems) {
    const item = row.item_name.trim().toLowerCase();
    const color = row.color.trim().toLowerCase();

    if (item && allColors.includes(color)) {
      if (!ownedItems.includes(item)) ownedItems.push(item);
      if (!itemColors[item]) itemColors[item] = [];
      if (!itemColors[item].includes(color)) itemColors[item].push(color);
    }
  }
  return { ownedItems, itemColors };
}

function findRecommendedOutfits(ownedItems) {
  return outfits.filter(outfit =>
    outfit.every(item => ownedItems.includes(item))
  );
}

function getColorCombinationsForOutfit(outfit, itemColors) {
  const results = [];

  if (outfit.length === 2) {
    const [item1, item2] = outfit;
    for (const c1 of itemColors[item1]) {
      for (const c2 of itemColors[item2]) {
        if (colorsMatch(c1, c2)) {
          results.push([
            { item: item1, color: c1 },
            { item: item2, color: c2 }
          ]);
        }
      }
    }
  }

  if (outfit.length === 3) {
    const [item1, item2, item3] = outfit;
    for (const c1 of itemColors[item1]) {
      for (const c2 of itemColors[item2]) {
        for (const c3 of itemColors[item3]) {
          if (colorsMatch(c1, c2) && colorsMatch(c1, c3) && colorsMatch(c2, c3)) {
            results.push([
              { item: item1, color: c1 },
              { item: item2, color: c2 },
              { item: item3, color: c3 }
            ]);
          }
        }
      }
    }
  }

  return results;
}

function findDbItemIds(combo) {
  const dbItems = window.DB_WARDROBE || [];
  const ids = [];
  for (const part of combo) {
    const match = dbItems.find(
      row => row.item_name.toLowerCase() === part.item && row.color.toLowerCase() === part.color
    );
    if (match) ids.push(match.item_id);
  }
  return ids;
}

async function saveComboToDb(btn, outfitName, item1Id, item2Id) {
  const card = btn.closest(".result-card");
  const input = card.querySelector(".occasion-input");
  const occasion = input.value.trim();

  if (!/^[A-Za-z\s]+$/.test(occasion)) {
    alert("Invalid occasion! Please type letters only (e.g., Uni, Gym, Casual) and do not leave it empty.");
    input.focus();
    return;
  }

  btn.disabled = true;
  input.disabled = true;
  btn.textContent = "Saving...";

  const res = await fetch("/save-outfit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      outfit_name: outfitName,
      occasion: occasion,
      item1_id: item1Id,
      item2_id: item2Id
    })
  });

  const data = await res.json();
  if (data.ok) {
    btn.textContent = "Saved ✓";
  } else {
    btn.disabled = false;
    input.disabled = false;
    btn.textContent = "Save Outfit";
    alert(data.error || "Could not save outfit.");
  }
}

function renderResults(recommendedOutfits, itemColors) {
  const resultBox = document.getElementById("resultBox");

  if (recommendedOutfits.length === 0) {
    resultBox.innerHTML = `
      <div class="result-card">
        No matching outfit pairs yet.<br>
        Add a top and bottom on the left (e.g., <strong>hoodie</strong> + <strong>jeans</strong>).
      </div>
    `;
    return;
  }

  let html = "";

  for (const outfit of recommendedOutfits) {
    const combos = getColorCombinationsForOutfit(outfit, itemColors);

    html += `
      <div class="result-card featured">
        <strong>${outfit.join(" + ")}</strong>
      </div>
    `;

    if (combos.length === 0) {
      html += `<div class="result-card">No matching color combinations for this outfit.</div>`;
    } else {
      for (const combo of combos) {
        const line = combo.map(part => `${part.item} (${part.color})`).join(" + ");
        const cleanOutfitName = combo.map(part => `${part.color} ${part.item}`).join(" and ");
        const ids = findDbItemIds(combo);
        const item1Id = ids[0];
        const item2Id = ids[ids.length - 1];

        html += `
          <div class="result-card">
            <div>${line}</div>
            <div style="margin-top: 10px; display: flex; gap: 8px; justify-content: center; align-items: center;">
              <input class="occasion-input" type="text" placeholder="Type occasion (e.g. Uni)" required pattern="^[A-Za-z\\s]+$">
              <button class="save-outfit-btn" onclick="saveComboToDb(this, '${cleanOutfitName}', ${item1Id}, ${item2Id})">Save Outfit</button>
            </div>
          </div>
        `;
      }
    }
  }

  resultBox.innerHTML = html;
}

window.addEventListener("DOMContentLoaded", () => {
  const dbItems = window.DB_WARDROBE || [];
  const resultBox = document.getElementById("resultBox");

  if (dbItems.length === 0) {
    resultBox.innerHTML = `
      <div class="result-card">
        Your wardrobe database is empty.<br>
        Add your first clothing item using the form on the left!
      </div>
    `;
    return;
  }

  const { ownedItems, itemColors } = buildWardrobeFromDb(dbItems);
  const recommendedOutfits = findRecommendedOutfits(ownedItems);
  renderResults(recommendedOutfits, itemColors);
});

const scrollBtn = document.getElementById("scrollBtn");
let atTop = window.location.hash !== "#section2";

if (!atTop) {
  scrollBtn.textContent = "↑";
  scrollBtn.setAttribute("aria-label", "Scroll up");
}

scrollBtn.addEventListener("click", () => {
  if (atTop) {
    document.getElementById("section2").scrollIntoView({ behavior: "smooth" });
    scrollBtn.textContent = "↑";
    scrollBtn.setAttribute("aria-label", "Scroll up");
    atTop = false;
  } else {
    document.getElementById("section1").scrollIntoView({ behavior: "smooth" });
    scrollBtn.textContent = "↓";
    scrollBtn.setAttribute("aria-label", "Scroll down");
    atTop = true;
  }
});