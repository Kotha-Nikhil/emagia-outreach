# Sales Command Center

Production-grade multi-agent system for automated, compliant outreach across LinkedIn, Email, and Intent Listening channels.

## Features

- **LinkedIn DM Agent**: Generates personalized LinkedIn messages
- **Email Conversation Agent**: Creates professional B2B emails
- **Intent Listener Agent**: Finds and scores intent signals from web feeds
- **RAG Integration**: Retrieval-augmented generation from product docs
- **Human-in-the-loop**: All outbound messages are drafts requiring approval
- **Safety & Compliance**: Rate limiting, opt-out support, privacy-first

## Quick Start

### 1. Install Dependencies

```bash
cd emagia_agents  # backend directory
pip install -r requirements.txt
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your API keys:

```bash
cp .env.example .env
# Edit .env with your keys
```

### 3. Initialize Database

```bash
python scripts/init_db.py
```

### 4. Run the API

```bash
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`

## API Endpoints

### Agents

- `POST /api/v1/agents/linkedin-dm` - Generate LinkedIn DM
- `POST /api/v1/agents/email-conversation` - Generate email
- `POST /api/v1/agents/intent-listener` - Process intent signals

### Prospects

- `GET /api/v1/prospects` - List prospects
- `POST /api/v1/prospects` - Create prospect
- `GET /api/v1/prospects/{id}` - Get prospect
- `PATCH /api/v1/prospects/{id}` - Update prospect

### Campaigns

- `GET /api/v1/campaigns` - List campaigns
- `POST /api/v1/campaigns` - Create campaign

## Architecture

See `ARCHITECTURE.md` for detailed system design.

## Safety & Compliance

- All outbound messages are **drafts** returned as JSON for human approval
- Rate limiting per channel per day
- Email templates include unsubscribe links
- Privacy-first: Only business contact info stored

## Next Steps

1. Integrate actual LLM calls (OpenAI/Google) in agent implementations
2. Implement real LinkedIn/Email connectors (replace mocks)
3. Set up LangGraph orchestration workflows
4. Load product docs into RAG vector store
5. Add unit tests for core logic

## License

Sales Command Center
