import re
import mysql.connector
from flask import Flask, render_template, request, redirect, url_for, jsonify, flash

app = Flask(__name__)
app.secret_key = "novaflare-secret-key"

# Update password if your MySQL root user has one (XAMPP default is "")
DB_CONFIG = {
    "host": "localhost",
    "user": "root",
    "password": "Rajoob1212$",
    "database": "novaflare_db",
}


def get_db():
    return mysql.connector.connect(**DB_CONFIG)


def init_db():
    # Connect without database first to ensure novaflare_db exists
    conn = mysql.connector.connect(
        host=DB_CONFIG["host"],
        user=DB_CONFIG["user"],
        password=DB_CONFIG["password"],
    )
    cursor = conn.cursor()
    with open("schema.sql", "r", encoding="utf-8") as f:
        sql_commands = f.read().split(";")
        for command in sql_commands:
            if command.strip():
                cursor.execute(command)
    conn.commit()
    cursor.close()
    conn.close()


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
            conn = get_db()
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO wardrobe_items (item_name, color, category) VALUES (%s, %s, %s)",
                (item_name, color, category),
            )
            conn.commit()
            cursor.close()
            conn.close()
            flash(f"Added '{item_name}' ({color}) to wardrobe!", "success")

        return redirect(url_for("index") + "#section2")

    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM wardrobe_items")
    items = cursor.fetchall()
    cursor.close()
    conn.close()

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

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO saved_outfits (outfit_name, occasion, item1_id, item2_id) VALUES (%s, %s, %s, %s)",
        (outfit_name, occasion, item1_id, item2_id),
    )
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({"ok": True})


@app.route("/search", methods=["GET"])
def search():
    q_item = request.args.get("q_item", "").strip()
    q_join = request.args.get("q_join", "").strip()

    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    cursor.execute(
        "SELECT * FROM wardrobe_items WHERE item_name LIKE %s OR color LIKE %s",
        (f"%{q_item}%", f"%{q_item}%"),
    )
    single_results = cursor.fetchall()

    cursor.execute(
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
        WHERE o.outfit_name LIKE %s
           OR o.occasion LIKE %s
           OR i1.item_name LIKE %s OR i1.color LIKE %s
           OR i2.item_name LIKE %s OR i2.color LIKE %s
        """,
        (f"%{q_join}%", f"%{q_join}%", f"%{q_join}%", f"%{q_join}%", f"%{q_join}%", f"%{q_join}%"),
    )
    join_results = cursor.fetchall()

    cursor.close()
    conn.close()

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
    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT * FROM wardrobe_items")
    items = cursor.fetchall()

    cursor.execute(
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
    )
    outfits = cursor.fetchall()

    cursor.close()
    conn.close()
    return render_template("manage.html", items=items, outfits=outfits, error=error)


@app.route("/update/<int:item_id>", methods=["POST"])
def update_item(item_id):
    item_name = request.form.get("item_name", "").strip().lower()
    color = request.form.get("color", "").strip().lower()
    category = request.form.get("category", "").strip()

    if not (is_valid_text(item_name) and is_valid_text(color) and is_valid_text(category)):
        return redirect(url_for("manage", error="Update blocked! Letters only, no empty fields."))

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "UPDATE wardrobe_items SET item_name = %s, color = %s, category = %s WHERE item_id = %s",
        (item_name, color, category, item_id),
    )
    conn.commit()
    cursor.close()
    conn.close()
    return redirect(url_for("manage"))


@app.route("/delete/<int:item_id>", methods=["POST"])
def delete_item(item_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM wardrobe_items WHERE item_id = %s", (item_id,))
    conn.commit()
    cursor.close()
    conn.close()
    return redirect(url_for("manage"))


if __name__ == "__main__":
    init_db()
    app.run(debug=True)