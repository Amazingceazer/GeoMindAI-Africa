# Clone the repository
git clone https://github.com/your-org/geomind-ai.git
cd geomind-ai

# Backend setup
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Frontend setup
cd frontend
npm install
npm run build

# Environment configuration
cp .env.example .env
# Edit .env with your API keys and database credentials

# Run the application
cd ..
python -m uvicorn app.main:app --reload