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
    (colorMatch[c1].includes(c2)) ||
    (colorMatch[c2].includes(c1))
  );
}

function parseWardrobeInput(text) { //breaks the input to be like python one 
  const ownedItems = [];
  const itemColors = {};

  const lines = text
    .split("\n")
    .map(line => line.trim().toLowerCase())
    .filter(line => line !== "");

  for (const line of lines) {
    const parts = line.split(":");
    if (parts.length < 2) continue;

    const item = parts[0].trim();
    const colorsText = parts.slice(1).join(":").trim();

    const colorList = colorsText
      .split(",")
      .map(color => color.trim().toLowerCase())
      .filter(color => color !== "" && allColors.includes(color));

    if (item !== "" && colorList.length > 0) {
      ownedItems.push(item);
      itemColors[item] = colorList;
    }
  }

  return { ownedItems, itemColors };
}

function findRecommendedOutfits(ownedItems) { //python code to js code, outift matching logic
  return outfits.filter(outfit =>
    outfit.every(item => ownedItems.includes(item))
  );
}

function getColorCombinationsForOutfit(outfit, itemColors) { //python color matching logic to js code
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
          const match12 = colorsMatch(c1, c2);
          const match13 = colorsMatch(c1, c3);
          const match23 = colorsMatch(c2, c3);

          if (match12 && match13 && match23) {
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

function renderResults(recommendedOutfits, itemColors) {
  const resultBox = document.getElementById("resultBox");

  if (recommendedOutfits.length === 0) {
    resultBox.innerHTML = `
      <div class="result-card">
        No valid outfit combinations found from your wardrobe.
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
      html += `
        <div class="result-card">
          No matching color combinations for this outfit.
        </div>
      `;
    } else {
      for (const combo of combos) {
        const line = combo
          .map(part => `${part.item} (${part.color})`)
          .join(" + ");

        html += `
          <div class="result-card">
            ${line}
          </div>
        `;
      }
    }
  }

  resultBox.innerHTML = html;
}

document.querySelector(".generate-btn").addEventListener("click", () => { //main func wait for press then start
  const inputText = document.getElementById("userInput").value;
  const { ownedItems, itemColors } = parseWardrobeInput(inputText);

  const resultBox = document.getElementById("resultBox");

  if (ownedItems.length === 0) {
    resultBox.innerHTML = `
      <div class="result-card">
        Please enter your wardrobe like this:<br><br>
        hoodie: black, white<br>
        jeans: light blue, black
      </div>
    `;
    return;
  }

  const recommendedOutfits = findRecommendedOutfits(ownedItems);
  renderResults(recommendedOutfits, itemColors);
});

const scrollBtn = document.getElementById("scrollBtn");
let atTop = true;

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

