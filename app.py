# Entry point: Vercel starts the site from this file, and on this computer
#   python app.py               starts the site on http://127.0.0.1:5000
#   flask --app app init-db     creates the tables again with the demo data
# The code itself is in the "backend" folder.
from backend.app import app

if __name__ == "__main__":
    app.run(debug=True)
