# Entry point for Vercel and "python app.py". The code is in backend/.
from backend.app import app

if __name__ == "__main__":
    app.run(debug=True)
