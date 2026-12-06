import re
import sqlite3
from flask import Flask, render_template, request, redirect, url_for, jsonify, flash

app = Flask(__name__)
app.secret_key = "novaflare-secret-key"
DB_NAME = "novaflare.db"


def get_db():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db():
    with get_db() as conn:
        with open("schema.sql", "r", encoding="utf-8") as f:
            conn.executescript(f.read())


def is_valid_text(text):
    if not text or not text.strip():
        return False
    return bool(re.fullmatch(r"[A-Za-z\s]+", text.strip()))


@app.route("/", methods=["GET", "POST"])
def index():
    if request.method == "POST":
        item_name = request.form.get("item_name", "").strip().lower()
        color = request.form.get("color", "").strip().lower()
        category = request.form.get("category", "").strip()

        if not (is_valid_text(item_name) and is_valid_text(color) and is_valid_text(category)):
            flash("Submission blocked! Use letters only (e.g., 'hoodie', not '12345') and fill all fields.", "error")
        else:
            with get_db() as conn:
                conn.execute(
                    "INSERT INTO wardrobe_items (item_name, color, category) VALUES (?, ?, ?)",
                    (item_name, color, category),
                )
                conn.commit()
            flash(f"Added '{item_name}' ({color}) to wardrobe!", "success")

        return redirect(url_for("index") + "#section2")

    with get_db() as conn:
        rows = conn.execute("SELECT * FROM wardrobe_items").fetchall()
        items = [dict(row) for row in rows]

    return render_template("index.html", items=items)


@app.route("/save-outfit", methods=["POST"])
def save_outfit():
    data = request.get_json(silent=True) or {}
    outfit_name = str(data.get("outfit_name", "")).strip()
    occasion = str(data.get("occasion", "")).strip()
    item1_id = data.get("item1_id")
    item2_id = data.get("item2_id")

    if not (
        is_valid_text(outfit_name)
        and is_valid_text(occasion)
        and isinstance(item1_id, int)
        and isinstance(item2_id, int)
    ):
        return jsonify({"ok": False, "error": "Invalid input! Occasion must be letters only and cannot be empty."}), 400

    with get_db() as conn:
        conn.execute(
            "INSERT INTO saved_outfits (outfit_name, occasion, item1_id, item2_id) VALUES (?, ?, ?, ?)",
            (outfit_name, occasion, item1_id, item2_id),
        )
        conn.commit()
    return jsonify({"ok": True})


@app.route("/search", methods=["GET"])
def search():
    q_item = request.args.get("q_item", "").strip()
    q_join = request.args.get("q_join", "").strip()

    with get_db() as conn:
        single_results = conn.execute(
            "SELECT * FROM wardrobe_items WHERE item_name LIKE ? OR color LIKE ?",
            (f"%{q_item}%", f"%{q_item}%"),
        ).fetchall()

        join_results = conn.execute(
            """
            SELECT o.outfit_id,
                   o.outfit_name,
                   o.occasion,
                   i1.item_name AS item1_name,
                   i1.color AS item1_color,
                   i2.item_name AS item2_name,
                   i2.color AS item2_color
            FROM saved_outfits o
            INNER JOIN wardrobe_items i1 ON o.item1_id = i1.item_id
            INNER JOIN wardrobe_items i2 ON o.item2_id = i2.item_id
            WHERE o.outfit_name LIKE ?
               OR o.occasion LIKE ?
               OR i1.item_name LIKE ? OR i1.color LIKE ?
               OR i2.item_name LIKE ? OR i2.color LIKE ?
            """,
            (f"%{q_join}%", f"%{q_join}%", f"%{q_join}%", f"%{q_join}%", f"%{q_join}%", f"%{q_join}%"),
        ).fetchall()

    return render_template(
        "search.html",
        single_results=single_results,
        join_results=join_results,
        q_item=q_item,
        q_join=q_join,
    )


@app.route("/manage", methods=["GET"])
def manage():
    error = request.args.get("error")
    with get_db() as conn:
        items = conn.execute("SELECT * FROM wardrobe_items").fetchall()
        outfits = conn.execute(
            """
            SELECT o.outfit_id,
                   o.outfit_name,
                   o.occasion,
                   i1.item_name AS item1_name,
                   i1.color AS item1_color,
                   i2.item_name AS item2_name,
                   i2.color AS item2_color
            FROM saved_outfits o
            INNER JOIN wardrobe_items i1 ON o.item1_id = i1.item_id
            INNER JOIN wardrobe_items i2 ON o.item2_id = i2.item_id
            """
        ).fetchall()
    return render_template("manage.html", items=items, outfits=outfits, error=error)


@app.route("/update/<int:item_id>", methods=["POST"])
def update_item(item_id):
    item_name = request.form.get("item_name", "").strip().lower()
    color = request.form.get("color", "").strip().lower()
    category = request.form.get("category", "").strip()

    if not (is_valid_text(item_name) and is_valid_text(color) and is_valid_text(category)):
        return redirect(url_for("manage", error="Update blocked! Letters only, no empty fields."))

    with get_db() as conn:
        conn.execute(
            "UPDATE wardrobe_items SET item_name = ?, color = ?, category = ? WHERE item_id = ?",
            (item_name, color, category, item_id),
        )
        conn.commit()
    return redirect(url_for("manage"))


@app.route("/delete/<int:item_id>", methods=["POST"])
def delete_item(item_id):
    with get_db() as conn:
        conn.execute("DELETE FROM wardrobe_items WHERE item_id = ?", (item_id,))
        conn.commit()
    return redirect(url_for("manage"))


if __name__ == "__main__":
    init_db()
    app.run(debug=True)