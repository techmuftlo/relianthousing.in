import os
import sys
import json
import time
import urllib.request
import urllib.error
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor, as_completed

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
LOCAL_BACKUP_DIR = os.path.join(PROJECT_DIR, "data-backup")
PARENT_BACKUP_DIR = os.path.join(os.path.dirname(PROJECT_DIR), "backup")

# Default to local data-backup, fallback to parent backup if present
BACKUP_DIR = LOCAL_BACKUP_DIR if os.path.exists(LOCAL_BACKUP_DIR) else PARENT_BACKUP_DIR
DATE_WISE_DIR = os.path.join(BACKUP_DIR, "date_wise")
DAILY_FORMS_DIR = os.path.join(DATE_WISE_DIR, "daily_forms")
MONTHLY_FORMS_DIR = os.path.join(DATE_WISE_DIR, "monthly_forms")

BASE_API = "https://reliant-backend-kappa.vercel.app/api"

os.makedirs(BACKUP_DIR, exist_ok=True)
os.makedirs(DATE_WISE_DIR, exist_ok=True)
os.makedirs(DAILY_FORMS_DIR, exist_ok=True)
os.makedirs(MONTHLY_FORMS_DIR, exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "application/json"
}

def fetch_json(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))

def parse_iso_or_custom_date(item):
    """Extract standard ISO string and YYYY-MM-DD from an item's date fields."""
    date_candidates = [
        item.get("createdAt"),
        item.get("submittedAt"),
        item.get("timestamp"),
        (item.get("data") or {}).get("submittedAt") if isinstance(item.get("data"), dict) else None,
        (item.get("data") or {}).get("timestamp") if isinstance(item.get("data"), dict) else None,
        (item.get("data") or {}).get("submissionDate") if isinstance(item.get("data"), dict) else None,
        item.get("updatedAt"),
        item.get("date"),
    ]
    for d in date_candidates:
        if not d or not isinstance(d, str):
            continue
        d = d.strip()
        # ISO format: 2026-11-22T23:34:56.440Z or 2026-11-22
        if len(d) >= 10 and d[4] == '-' and d[7] == '-':
            try:
                dt = datetime.fromisoformat(d.replace("Z", "+00:00"))
                return dt.isoformat(), dt.strftime("%Y-%m-%d"), dt.strftime("%Y-%m")
            except Exception:
                return d, d[:10], d[:7]
        # DD/MM/YYYY format: 23/11/2026
        if len(d) == 10 and d[2] == '/' and d[5] == '/':
            try:
                dt = datetime.strptime(d, "%d/%m/%Y")
                return dt.isoformat(), dt.strftime("%Y-%m-%d"), dt.strftime("%Y-%m")
            except Exception:
                pass
    return "1970-01-01T00:00:00Z", "1970-01-01", "1970-01"

def sort_by_date(items, reverse=True):
    def sort_key(item):
        iso_str, _, _ = parse_iso_or_custom_date(item)
        return iso_str
    return sorted(items, key=sort_key, reverse=reverse)

def group_by_date(items):
    by_day = {}
    by_month = {}
    for item in items:
        iso_str, day, month = parse_iso_or_custom_date(item)
        by_day.setdefault(day, []).append(item)
        by_month.setdefault(month, []).append(item)
    return by_day, by_month

print("=== Starting Reliant Housing Data Backup ===")

# 1. Projects
print("\n[1/6] Fetching Projects...")
projects_res = fetch_json(f"{BASE_API}/projects")
raw_projects = projects_res.get("data", [])
projects = sort_by_date(raw_projects)
with open(os.path.join(BACKUP_DIR, "projects.json"), "w", encoding="utf-8") as f:
    json.dump(projects, f, indent=2, ensure_ascii=False)
print(f"-> Saved {len(projects)} projects to projects.json (sorted date-wise)")

# 2. Events
print("\n[2/6] Fetching Events...")
events_res = fetch_json(f"{BASE_API}/events")
raw_events = events_res.get("data", [])
events = sort_by_date(raw_events)
with open(os.path.join(BACKUP_DIR, "events.json"), "w", encoding="utf-8") as f:
    json.dump(events, f, indent=2, ensure_ascii=False)
print(f"-> Saved {len(events)} events to events.json (sorted date-wise)")

# 3. Careers
print("\n[3/6] Fetching Careers...")
careers_res = fetch_json(f"{BASE_API}/careers")
raw_careers = careers_res.get("data", [])
careers = sort_by_date(raw_careers)
with open(os.path.join(BACKUP_DIR, "careers.json"), "w", encoding="utf-8") as f:
    json.dump(careers, f, indent=2, ensure_ascii=False)
print(f"-> Saved {len(careers)} careers to careers.json (sorted date-wise)")

# 4. Blogs (List + full detailed EditorJS content for each blog)
print("\n[4/6] Fetching Blogs list & full EditorJS articles...")
blogs_res = fetch_json(f"{BASE_API}/blogs?limit=500")
raw_blogs_list = blogs_res.get("data", [])
print(f"-> Found {len(raw_blogs_list)} blogs in catalog. Fetching individual full contents...")

detailed_blogs = []
def fetch_blog_detail(b):
    slug = b.get("slug")
    if not slug:
        return b
    try:
        url = f"{BASE_API}/blogs/{slug}"
        res = fetch_json(url)
        detail = res.get("data", {})
        if detail and detail.get("content"):
            return detail
    except Exception as e:
        print(f"   Warning: could not fetch detail for '{slug}': {e}")
    return b

with ThreadPoolExecutor(max_workers=5) as executor:
    future_to_blog = {executor.submit(fetch_blog_detail, b): b for b in raw_blogs_list}
    for future in as_completed(future_to_blog):
        detailed_blogs.append(future.result())

detailed_blogs = sort_by_date(detailed_blogs)
with open(os.path.join(BACKUP_DIR, "blogs.json"), "w", encoding="utf-8") as f:
    json.dump(detailed_blogs, f, indent=2, ensure_ascii=False)
print(f"-> Saved {len(detailed_blogs)} complete detailed blogs to blogs.json (sorted date-wise)")

# 5. Forms / Leads
print("\n[5/6] Fetching Form Submissions (Leads)...")
forms_res = fetch_json(f"{BASE_API}/forms")
raw_forms = forms_res.get("data", [])
forms = sort_by_date(raw_forms)
with open(os.path.join(BACKUP_DIR, "forms.json"), "w", encoding="utf-8") as f:
    json.dump(forms, f, indent=2, ensure_ascii=False)
print(f"-> Saved {len(forms)} form responses to forms.json (sorted date-wise)")

# 6. Admins (from existing backend backup)
print("\n[6/6] Backing up Admins...")
admin_file_src = "/home/ghost/Videos/Muftlo/relianthousing.in/reliant.backend/bakupfolder/admins.json"
admins = []
if os.path.exists(admin_file_src):
    with open(admin_file_src, "r", encoding="utf-8") as f:
        admins = json.load(f)
with open(os.path.join(BACKUP_DIR, "admins.json"), "w", encoding="utf-8") as f:
    json.dump(admins, f, indent=2, ensure_ascii=False)
print(f"-> Saved {len(admins)} admin accounts to admins.json")

# =========================================================
# Date-wise Grouping and Partitioning
# =========================================================
print("\n=== Generating Date-Wise Partitions ===")

# Forms by Date
forms_by_day, forms_by_month = group_by_date(forms)
# Sort date keys descending
sorted_days = sorted(forms_by_day.keys(), reverse=True)
sorted_months = sorted(forms_by_month.keys(), reverse=True)

forms_date_summary = {
    day: {
        "count": len(forms_by_day[day]),
        "submissions": forms_by_day[day]
    }
    for day in sorted_days
}
with open(os.path.join(DATE_WISE_DIR, "forms_by_day.json"), "w", encoding="utf-8") as f:
    json.dump(forms_date_summary, f, indent=2, ensure_ascii=False)

forms_month_summary = {
    month: {
        "count": len(forms_by_month[month]),
        "submissions": forms_by_month[month]
    }
    for month in sorted_months
}
with open(os.path.join(DATE_WISE_DIR, "forms_by_month.json"), "w", encoding="utf-8") as f:
    json.dump(forms_month_summary, f, indent=2, ensure_ascii=False)

# Write individual daily form files into daily_forms/
for day in sorted_days:
    day_file = os.path.join(DAILY_FORMS_DIR, f"{day}.json")
    with open(day_file, "w", encoding="utf-8") as f:
        json.dump(forms_by_day[day], f, indent=2, ensure_ascii=False)

# Write individual monthly form files into monthly_forms/
for month in sorted_months:
    month_file = os.path.join(MONTHLY_FORMS_DIR, f"{month}.json")
    with open(month_file, "w", encoding="utf-8") as f:
        json.dump(forms_by_month[month], f, indent=2, ensure_ascii=False)

print(f"-> Exported {len(sorted_days)} daily form files to {DAILY_FORMS_DIR}")
print(f"-> Exported {len(sorted_months)} monthly form files to {MONTHLY_FORMS_DIR}")

# Blogs by Date
blogs_by_day, blogs_by_month = group_by_date(detailed_blogs)
with open(os.path.join(DATE_WISE_DIR, "blogs_by_date.json"), "w", encoding="utf-8") as f:
    json.dump(
        {day: blogs_by_day[day] for day in sorted(blogs_by_day.keys(), reverse=True)},
        f,
        indent=2,
        ensure_ascii=False
    )
print(f"-> Saved blogs_by_date.json ({len(blogs_by_day)} distinct dates)")

# Projects by Date
projects_by_day, _ = group_by_date(projects)
with open(os.path.join(DATE_WISE_DIR, "projects_by_date.json"), "w", encoding="utf-8") as f:
    json.dump(
        {day: projects_by_day[day] for day in sorted(projects_by_day.keys(), reverse=True)},
        f,
        indent=2,
        ensure_ascii=False
    )

# Careers by Date
careers_by_day, _ = group_by_date(careers)
with open(os.path.join(DATE_WISE_DIR, "careers_by_date.json"), "w", encoding="utf-8") as f:
    json.dump(
        {day: careers_by_day[day] for day in sorted(careers_by_day.keys(), reverse=True)},
        f,
        indent=2,
        ensure_ascii=False
    )

# Events by Date
events_by_day, _ = group_by_date(events)
with open(os.path.join(DATE_WISE_DIR, "events_by_date.json"), "w", encoding="utf-8") as f:
    json.dump(
        {day: events_by_day[day] for day in sorted(events_by_day.keys(), reverse=True)},
        f,
        indent=2,
        ensure_ascii=False
    )

# Overall Summary
summary = {
    "backup_timestamp": datetime.now().isoformat(),
    "source_api": BASE_API,
    "destination": BACKUP_DIR,
    "total_counts": {
        "projects": len(projects),
        "blogs": len(detailed_blogs),
        "events": len(events),
        "careers": len(careers),
        "forms": len(forms),
        "admins": len(admins),
    },
    "date_spans": {
        "forms": {
            "oldest": sorted_days[-1] if sorted_days else None,
            "newest": sorted_days[0] if sorted_days else None,
            "total_days_with_data": len(sorted_days),
            "total_months_with_data": len(sorted_months),
        },
        "blogs": {
            "count": len(detailed_blogs),
            "newest": sorted(blogs_by_day.keys(), reverse=True)[0] if blogs_by_day else None,
            "oldest": sorted(blogs_by_day.keys(), reverse=True)[-1] if blogs_by_day else None,
        }
    }
}
with open(os.path.join(BACKUP_DIR, "backup_summary.json"), "w", encoding="utf-8") as f:
    json.dump(summary, f, indent=2)

print("\n=== Data Backup Completed Successfully! ===")
print(json.dumps(summary, indent=2))

