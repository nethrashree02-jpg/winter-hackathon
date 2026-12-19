"""Idempotent demo seed script for GiftGuard AI.
Creates clearly documented sample data for immediate exploration without
interfering with real organiser/participant registrations.
"""
from .auth import hash_password
from .db import get_db, init_db, log_audit, utc_now_iso
from .matching import generate_secret_santa_pairs


def seed_demo_data() -> None:
    init_db()
    now = utc_now_iso()
    with get_db() as conn:
        existing = conn.execute(
            "SELECT id FROM organisers WHERE email = ?", ("organiser@giftguard.ai",)
        ).fetchone()
        if existing:
            return

        cur = conn.execute(
            """
            INSERT INTO organisers (full_name, email, phone, password_hash, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                "Ananya Sharma",
                "organiser@giftguard.ai",
                "+91 98200 12345",
                hash_password("Organiser@2026"),
                now,
            ),
        )
        org_id = cur.lastrowid

        # Event 1: Pre-matching college fest event (GIFT-XMAS-4829)
        ev1_cur = conn.execute(
            """
            INSERT INTO events (
                organiser_id, event_code, name, organisation,
                event_date, exchange_deadline, min_budget, max_budget,
                description, wishes_locked, matching_completed, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
            """,
            (
                org_id,
                "GIFT-XMAS-4829",
                "Winter Spark Tech Fest 2026",
                "St. Xavier's Institute of Technology",
                "2026-12-24",
                "2026-12-22",
                350,
                700,
                "Annual Computer Science department Secret Santa celebration. Wrap your gift with only your recipient's festive alias on the tag!",
                now,
            ),
        )
        ev1_id = ev1_cur.lastrowid

        ev1_participants = [
            ("Rohan Deshmukh", "CS2026-101", "9876543211", "Snowflake Nova", "❄️", "#1B4D3E", 500, "Coffee, minimal desk tech, reading", "Pending", "A matte ceramic coffee mug or a specialty cold brew tasting pack for hostel nights.", "Lifestyle"),
            ("Meera Nair", "CS2026-102", "9876543212", "Merry Penguin", "🐧", "#234F41", 550, "Books, journaling, pastel stationery", "Pending", "A dotted hardcover bullet journal or warm fiction novel like Before the Coffee Gets Cold.", "Stationery"),
            ("Kabir Verma", "CS2026-103", "9876543213", "Golden Reindeer", "🦌", "#7A5B1A", 500, "Gadgets, wireless audio, coding", "Pending", "A neat cable organiser pouch or silent wireless mouse for my laptop bag.", "Technology"),
            ("Priya Iyer", "CS2026-104", "9876543214", "Frosty Star", "⭐", "#245746", 450, "Cozy fashion, candles, winter care", "Pending", "A vanilla pine scented soy candle or cozy winter crew socks gift box.", "Lifestyle"),
            ("Aditya Kulkarni", "CS2026-105", "9876543215", "Candy Cane", "🍬", "#7F2A2A", 600, "Travel, personalised items, cricket", "Pending", "A personalised wooden keychain or canvas tote bag I can carry to lectures.", "Personalised Gifts"),
            ("Diya Sen", "CS2026-106", "9876543216", "Winter Fox", "🦊", "#8A4A20", 500, "Books, skincare, plants", "Pending", None, None),
        ]

        santa_pw_hash = hash_password("Santa@2026")
        for full_name, oid, phone, alias, emoji, color, budget, prefs, ex_status, wish_desc, wish_cat in ev1_participants:
            p_cur = conn.execute(
                """
                INSERT INTO participants (
                    event_id, full_name, org_id, phone, password_hash,
                    anonymous_name, avatar_emoji, avatar_color, budget,
                    preferences, registration_status, exchange_status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Registered', ?, ?)
                """,
                (ev1_id, full_name, oid, phone, santa_pw_hash, alias, emoji, color, budget, prefs, ex_status, now),
            )
            if wish_desc:
                conn.execute(
                    """
                    INSERT INTO wishes (participant_id, event_id, description, category, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (p_cur.lastrowid, ev1_id, wish_desc, wish_cat or "General", now, now),
                )

        log_audit(conn, "organiser", org_id, "EVENT_CREATED", "Seeded demo event GIFT-XMAS-4829", ev1_id)

        # Event 2: Already-matched Studio event (STAR-NOEL-7314)
        ev2_cur = conn.execute(
            """
            INSERT INTO events (
                organiser_id, event_code, name, organisation,
                event_date, exchange_deadline, min_budget, max_budget,
                description, wishes_locked, matching_completed, matched_at, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)
            """,
            (
                org_id,
                "STAR-NOEL-7314",
                "Design Studio Holiday Exchange",
                "Emerald Craft Studio, Bengaluru",
                "2026-12-25",
                "2026-12-23",
                600,
                1200,
                "Our annual studio exchange with curated surprises. Matching is complete—reveal your secret mission!",
                now,
                now,
            ),
        )
        ev2_id = ev2_cur.lastrowid

        ev2_participants = [
            ("Vikram Rao", "EC-01", "9820111221", "Winter Fox", "🦊", "#8A4A20", 800, "Coffee, minimalist desk setup, brass", "Buying", "A sleek French press or insulated matte coffee tumbler for morning studio sprints.", "Lifestyle"),
            ("Nisha Menon", "EC-02", "9820111222", "Velvet Lantern", "🏮", "#5E3A24", 900, "Books, calligraphy, vintage stationery", "Wrapped", "A classic fountain pen starter kit or illustrated Indian architecture book.", "Stationery"),
            ("Siddharth Joshi", "EC-03", "9820111223", "Starlight Owl", "🦉", "#1E3A4C", 750, "Tech accessories, music, lighting", "Exchanged", "Warm LED ambient strip lights or a wooden phone dock for my desk.", "Technology"),
            ("Tanya Kapoor", "EC-04", "9820111224", "Cinnamon Spark", "✨", "#6E4D1D", 850, "Scarves, wax seals, personalised decor", "Pending", "A custom wax-seal stamp kit or cozy forest-green knit scarf for winter evenings.", "Personalised Gifts"),
        ]

        ev2_ids = []
        for full_name, oid, phone, alias, emoji, color, budget, prefs, ex_status, wish_desc, wish_cat in ev2_participants:
            p_cur = conn.execute(
                """
                INSERT INTO participants (
                    event_id, full_name, org_id, phone, password_hash,
                    anonymous_name, avatar_emoji, avatar_color, budget,
                    preferences, registration_status, exchange_status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Registered', ?, ?)
                """,
                (ev2_id, full_name, oid, phone, santa_pw_hash, alias, emoji, color, budget, prefs, ex_status, now),
            )
            ev2_ids.append(p_cur.lastrowid)
            conn.execute(
                """
                INSERT INTO wishes (participant_id, event_id, description, category, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (p_cur.lastrowid, ev2_id, wish_desc, wish_cat, now, now),
            )

        pairs = generate_secret_santa_pairs(ev2_ids)
        for giver_id, receiver_id in pairs:
            conn.execute(
                """
                INSERT INTO assignments (event_id, giver_id, receiver_id, created_at)
                VALUES (?, ?, ?, ?)
                """,
                (ev2_id, giver_id, receiver_id, now),
            )
        log_audit(conn, "organiser", org_id, "MATCHES_GENERATED", f"Matched {len(pairs)} participants", ev2_id)


if __name__ == "__main__":
    seed_demo_data()
    print("GiftGuard AI demo data ensured.")
