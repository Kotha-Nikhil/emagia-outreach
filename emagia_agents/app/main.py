"""FastAPI application entry point"""
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import agents, prospects, campaigns
from app.api.routes import intent_search, csv_upload, gmail_auth, saved_prospects, calendly
from app.api.routes import settings as settings_routes
from app.api.routes import lead_generation
from app.api.routes import dashboard as dashboard_routes
from app.models.database import Base, engine
from app.config import settings
import logging
import uuid

# Structured logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s %(levelname)s %(name)s %(message)s'
)

# Create database tables
Base.metadata.create_all(bind=engine)

def _seed_defaults():
    """Seed products, templates, and app settings when their tables are empty."""
    import json as _json
    from app.models.database import (
        SessionLocal, ProductSetting, TemplateSetting, AppSetting,
    )
    db = SessionLocal()
    try:
        # ---- Products -------------------------------------------------------
        if db.query(ProductSetting).count() == 0:
            products = [
                ProductSetting(
                    id="gia_alphacash", name="Gia AlphaCash", short_name="AlphaCash",
                    description="Cash Intelligence AI Super Agent that identifies Alpha Accounts -- the smallest set of customers whose delinquency drives the largest share of total past-due. Delivers a deterministic AR health check and prioritized recovery plan in under 60 seconds.",
                    key_features=_json.dumps([
                        "Deep Receivables Intelligence across AR ledgers, payment histories, CRM notes, and dispute records",
                        "Alpha Account Identification -- isolates the vital few driving the most past-due balance",
                        "Cash Discovery -- surfaces high-probability payment accounts and hidden recovery opportunities",
                        "Intelligent Prioritization -- ranks accounts by value, probability, and speed of cash conversion",
                        "Executive AR Dashboard with delinquency %, Alpha Account count, and on-account cash",
                        "On-Account Cash Detection -- reveals unapplied cash, credits, and intercompany balances",
                        "AI Chat & Deep Analysis PDF -- boardroom-ready export with narrative, charts, and action plan",
                        "Continuous AI Learning -- every payment outcome strengthens the models",
                    ]),
                    pain_points=_json.dumps([
                        "Collections effort spread thin across entire AR portfolio with no focus on high-impact accounts",
                        "Outdated AR aging reports -- by the time the spreadsheet is ready the data is old",
                        "No executive-level strategy to maximize cash conversion and working capital",
                        "On-account cash and credits hidden in the ledger, inflating stated past-due",
                    ]),
                    target_audience="CFOs, Private Equity Firms, Global Business Services, Shared Services Centers",
                    use_cases=_json.dumps(["AR Intelligence", "Cash Recovery", "Working Capital Optimization", "Board-level Reporting"]),
                ),
                ProductSetting(
                    id="gia_collect", name="Gia Collect", short_name="Collect",
                    description="AI Super Agent for Autonomous Collections. An outbound calling agent that works priority accounts 24/7 without adding headcount -- places calls, handles real-time conversations with natural human-like AI voice, captures promises-to-pay and disputes, and transcribes every call.",
                    key_features=_json.dumps([
                        "Automated Outbound Calling at scale with concurrent campaigns",
                        "Real-Time AI Conversation with natural human-like voice",
                        "Live Account Intelligence -- looks up customer/invoice data during the call",
                        "Promise-to-Pay & Dispute Capture with date, amount, and context",
                        "Post-Call Transcription -- speaker-separated, timestamped, compliance-ready",
                        "Sentiment Analysis -- scores each call Positive/Neutral/Negative",
                        "Multilingual support in 23+ languages",
                        "Compliance-First Architecture with full audit trail",
                    ]),
                    pain_points=_json.dumps([
                        "Manual collections calls cannot scale -- headcount limits follow-up capacity",
                        "Missed follow-ups on medium and small accounts growing into bad debt",
                        "No audit trail or transcription of customer conversations",
                        "Inconsistent customer experience across collectors",
                    ]),
                    target_audience="AR Leaders, Collections Managers, OTC Directors, CFOs",
                    use_cases=_json.dumps(["Autonomous Collections", "Soft Collections at Scale", "Compliance Logging", "Customer Engagement"]),
                ),
                ProductSetting(
                    id="order_management", name="Gia Order Management", short_name="Order Mgmt",
                    description="Autonomous Order Management Agent that captures purchase orders from omni-channel sources (email, portals, scans), validates against ERP master data, and posts sales orders achieving 80-95% touchless processing. Orders booked faster, shipping starts sooner, invoicing gets more accurate.",
                    key_features=_json.dumps([
                        "AI Document Capture from PDF, Excel, CSV, Word, and email body",
                        "Multi-Agent Orchestration -- 5 specialized agents (Classification, Extraction, Validation, ERP Connector, Email)",
                        "Validated Confidence Scoring -- Golden Record auto-posted at 95%+",
                        "Full Lifecycle Tracking from capture through fulfillment and delivery",
                        "ERP-Native Integrations for SAP, Oracle, NetSuite, MS Dynamics, JD Edwards",
                        "Multi-entity, multi-currency, multi-language processing",
                        "AI-drafted customer clarification emails for exceptions",
                    ]),
                    pain_points=_json.dumps([
                        "Manual PO data entry creates a backlog -- fulfillment and revenue wait",
                        "Keying errors cascade into returns, billing disputes, and customer escalations",
                        "Order volume growth outpaces processing capacity without proportional headcount",
                    ]),
                    target_audience="VP Finance, Shared Services Leaders, OTC Directors, Sales Operations, Customer Service",
                    use_cases=_json.dumps(["Touchless Order Processing", "O2C Cycle Acceleration", "Error Reduction", "Scalable Growth"]),
                ),
                ProductSetting(
                    id="credit_risk", name="AI-powered Credit Risk Management", short_name="Credit Risk",
                    description="Digital credit applications for paperless processing, real-time credit decisions, 5x faster customer onboarding, and 24/7 credit portfolio monitoring. Integrates global credit bureaus (D&B, Experian, CreditSafe) with AI-powered scoring and auto-decision engine.",
                    key_features=_json.dumps([
                        "Digital Mobile-Responsive Credit Applications with digital signatures",
                        "Prepackaged RPA Verification Bots for business validation and license checks",
                        "Integrated Global Credit Bureau Reports (D&B, Experian, CreditSafe, NACM, ICTF)",
                        "Configurable Credit Scoring and Auto-Decision Engine",
                        "Auto Order Hold/Release with algorithmic decision-making",
                        "Delegation-of-Authority workflow for approval chains",
                        "24/7 Credit Risk Portfolio Monitoring with real-time alerts",
                        "New and existing customer credit reviews on demand",
                    ]),
                    pain_points=_json.dumps([
                        "Slow manual credit review delaying customer onboarding",
                        "Blocked orders due to outdated credit limits and manual holds",
                        "Growing bad debt exposure from lack of real-time risk visibility",
                        "Complicated credit process requiring multiple exchanges with external systems",
                    ]),
                    target_audience="Credit Managers, Risk Officers, Controllers, AR Leaders",
                    use_cases=_json.dumps(["Digital Credit Applications", "Automated Credit Decisioning", "Risk Monitoring", "Customer Onboarding"]),
                ),
                ProductSetting(
                    id="receivables", name="AI-powered Receivables Management", short_name="Receivables",
                    description="Unified platform providing a 360-degree global view of all order-to-cash processes with intelligent cash flow forecasting, predictive analytics, and multi-level customer hierarchy support across multiple ERPs and organizations.",
                    key_features=_json.dumps([
                        "Customer & AR 360 -- all customer-related data and documents in one place",
                        "Multi-level Parent-Child Customer Hierarchy",
                        "Predictive Analytics-driven Collection Risk Bucketization",
                        "Intelligent Cash Flow Forecasting based on payment patterns",
                        "Multi-site, Multi-organizational Hierarchy support",
                        "Customer Master Rollup/down for credit risk, AR, statements, invoices",
                        "Machine learning to streamline the AR function",
                    ]),
                    pain_points=_json.dumps([
                        "No global visibility into receivables across ERPs and regions",
                        "Heavy dependence on legacy systems and manual processes",
                        "Disconnected systems making cash flow forecasting unpredictable",
                        "DSO and cash flow predictability remain constant challenges",
                    ]),
                    target_audience="AR Managers, Controllers, VP Finance, Treasury Managers",
                    use_cases=_json.dumps(["Global AR Visibility", "Cash Flow Forecasting", "DSO Reduction", "Multi-ERP Consolidation"]),
                ),
                ProductSetting(
                    id="collections", name="AI-powered Collections Automation", short_name="Collections",
                    description="Smart tools and configurable collection strategies that prioritize worklists, boost collections with AI-powered digital assistants, resolve disputes with smart handling, and enable touchless automation. Achieve 85%+ current AR and 30% DSO reduction.",
                    key_features=_json.dumps([
                        "Touchless Collections -- automated follow-ups from external feeds and customer activities",
                        "Intelligent Task Lists with automatic generation and prioritization",
                        "Dispute Management with 360-degree view of root causes, status, and resolution",
                        "Automated Dunning to minimize manual touches",
                        "Rules-driven Collection strategies configurable per customer",
                        "Promise-to-Pay (P2P) Tracking with real-time workbench",
                        "AI-Powered Digital Assistant for direct customer engagement",
                    ]),
                    pain_points=_json.dumps([
                        "Medium and small accounts neglected, growing into bad debt",
                        "No automatic account prioritization or escalation matrix",
                        "Manual dunning consuming resources that could do higher-value work",
                        "Difficult collections forecasting with no visibility into global receivables",
                    ]),
                    target_audience="Collections Managers, AR Specialists, OTC Directors",
                    use_cases=_json.dumps(["Automated Dunning", "Collections Prioritization", "Dispute Resolution", "Touchless Follow-up"]),
                ),
                ProductSetting(
                    id="cash_application", name="AI-powered Cash Application", short_name="Cash App",
                    description="Next-generation cloud-based platform achieving 95%+ touchless cash application. Integrates with 170+ global banks, lockboxes, ERP systems, and customer AP portals using AI/ML auto-match engine for invoice-to-receipt matching and automated ERP cash posting.",
                    key_features=_json.dumps([
                        "Single Cash Application Platform for Multiple ERPs",
                        "Cognitive Remittance and Lockbox Data Capture (cheques, PDFs, bank statements)",
                        "Seamless Banking Integrations with 170+ global and local banks",
                        "AI-driven Auto-match Engine with hundreds of pre-built rules",
                        "Remittance Auto-aggregation from customer AP portals",
                        "Multi-ERP, Multi-Language, Multi-Lockbox, Multi-Currency support",
                        "Digital Assistant Gia for automated voice/chat/email correspondence",
                        "Intelligent Exception Handling with smart suggestions",
                    ]),
                    pain_points=_json.dumps([
                        "Manual invoice matching is slow and error-prone at scale",
                        "Delayed cash posting into ERP systems hurting cash flow visibility",
                        "High volume of unapplied cash creating reconciliation challenges",
                        "Expensive lockbox fees and manual data processing costs",
                    ]),
                    target_audience="Cash Application Managers, AR Leaders, Controllers, Treasury",
                    use_cases=_json.dumps(["Touchless Cash Posting", "Bank Integration", "Remittance Processing", "Multi-ERP Reconciliation"]),
                ),
                ProductSetting(
                    id="giagpt", name="GiaGPT", short_name="GiaGPT",
                    description="Generative AI for Finance -- the world's first generative AI solution for order-to-cash operations. Finance leaders can chat with their reports, data, and documents using natural language to get instant, personalized insights with visual charts and graphs.",
                    key_features=_json.dumps([
                        "Natural Language Chat with enterprise financial data and documents",
                        "Instant Visual Charts and graphs generated from conversational queries",
                        "API-based Integration with existing enterprise finance systems",
                        "GPT Trust Layer -- data never goes to public cloud AI and is not used for training",
                        "Support for 15 languages including English, French, German, Spanish, Portuguese",
                        "Load any AR/AP/Treasury report or CSV spreadsheet for instant analysis",
                    ]),
                    pain_points=_json.dumps([
                        "Finance leaders waiting for analysts to produce reports",
                        "Manual sifting through spreadsheets and documents for insights",
                        "No quick way to get ad-hoc analysis of financial data",
                        "Data security concerns with public cloud AI services",
                    ]),
                    target_audience="CFOs, VP Finance, Controllers, Treasury Managers, AR/AP Managers, Credit Managers",
                    use_cases=_json.dumps(["Financial Data Chat", "Ad-hoc Reporting", "Executive Insights", "Compliance-safe AI Analytics"]),
                ),
                ProductSetting(
                    id="gia_docs", name="GiaDocs AI", short_name="GiaDocs",
                    description="Intelligent Document Processing for finance. Automates invoice and remittance data capture with AI, achieving 95%+ touchless document processing across multiple formats and 15 languages. Reduces manual data processing costs by over 90%.",
                    key_features=_json.dumps([
                        "95%+ touchless document data processing accuracy",
                        "Multi-format support: invoices, remittances, cheques, bank statements, lockbox files",
                        "AI-powered data extraction and validation",
                        "15 language support for global document processing",
                        "Reduces manual data processing by 90%, errors by 85%, processing time by 70%",
                    ]),
                    pain_points=_json.dumps([
                        "Manual data entry from invoices, remittances, and lockbox files",
                        "High error rates in manual document processing",
                        "Slow processing times for high-volume document workflows",
                        "Expensive lockbox fees from manual capture processes",
                    ]),
                    target_audience="AP Managers, AR Managers, Shared Services, Operations Leaders",
                    use_cases=_json.dumps(["Invoice Processing", "Remittance Capture", "Lockbox Automation", "Multi-language Document Handling"]),
                ),
                ProductSetting(
                    id="giapay", name="GiaPay", short_name="GiaPay",
                    description="B2B Payments Orchestration platform that modernizes customer payments with smarter, faster, and cost-effective payment flows in over 135 currencies. Accelerates customer payments and improves cash flow across global operations.",
                    key_features=_json.dumps([
                        "Multi-bank, multi-currency payment orchestration across 135+ currencies",
                        "Payment flow optimization for faster, frictionless B2B payments",
                        "Customer self-service payment portal",
                        "Secure on-demand access for customers to transact",
                        "Reduced payment processing time and costs",
                    ]),
                    pain_points=_json.dumps([
                        "Fragmented payment channels across banks and currencies",
                        "Slow cross-border payment processing",
                        "High payment processing costs and fees",
                        "Poor customer payment experience",
                    ]),
                    target_audience="Treasury Managers, AP/AR Leaders, CFOs, Payment Operations",
                    use_cases=_json.dumps(["Cross-border Payments", "Payment Consolidation", "Customer Payment Portal", "Cash Flow Acceleration"]),
                ),
            ]
            db.add_all(products)
            db.commit()

        # ---- Templates ------------------------------------------------------
        if db.query(TemplateSetting).count() == 0:
            templates = [
                # Email templates
                TemplateSetting(id="custom_email", type="email", name="AI-Generated Custom", subject="", body=""),
                TemplateSetting(
                    id="ar_visibility", type="email", name="AR Visibility",
                    subject="Real-time receivables visibility across {company_name}'s ERPs",
                    body=(
                        "Hi {first_name},\n\n"
                        "In most large enterprises we speak with, AR teams are still pulling aging and risk data from "
                        "multiple ERPs and regions, while DSO and cash flow predictability remain constant challenges.\n\n"
                        "We built an AI-powered Receivables Management platform that consolidates credit and collections "
                        "data into one real-time workbench, applies predictive models to highlight at-risk accounts, and "
                        "automates routine outreach while maintaining a complete audit trail.\n\n"
                        "If this is on your roadmap for this year, I would be happy to walk through a brief, tailored demo.\n\n"
                        "Best regards,\n{sender_name}"
                    ),
                ),
                TemplateSetting(
                    id="cash_recovery", type="email", name="Cash Recovery with AI",
                    subject="Unlock trapped cash in {company_name}'s AR portfolio",
                    body=(
                        "Hi {first_name},\n\n"
                        "Most CFOs we work with are surprised to learn how much recoverable cash is hiding in their AR "
                        "portfolio -- spread across aging accounts, unapplied credits, and intercompany balances.\n\n"
                        "Our AI platform, Gia AlphaCash, identifies your Alpha Accounts -- the smallest set of customers "
                        "holding the largest concentration of past-due -- and delivers a prioritized recovery plan in "
                        "under 60 seconds. Clients typically see 20-30% faster cash recovery.\n\n"
                        "Would you be open to a 15-minute session where we analyze your AR aging file and show what's "
                        "recoverable? No ERP project required.\n\n"
                        "Best,\n{sender_name}"
                    ),
                ),
                TemplateSetting(
                    id="collections_automation", type="email", name="AI Collections at Scale",
                    subject="Follow up with every account -- without adding headcount",
                    body=(
                        "Hi {first_name},\n\n"
                        "A common challenge we hear from AR leaders: there are simply too many accounts to follow up "
                        "with, and the highest-impact ones don't always get the attention they deserve.\n\n"
                        "Gia Collect is an AI voice agent that places outbound collections calls 24/7 in 23+ languages -- "
                        "handles conversations naturally, captures promises-to-pay, logs disputes, and transcribes every "
                        "call for compliance. No headcount increase required.\n\n"
                        "If scaling collections is on your radar, I'd love to show you a quick demo.\n\n"
                        "Best,\n{sender_name}"
                    ),
                ),
                TemplateSetting(
                    id="dso_reduction", type="email", name="DSO Reduction",
                    subject="How {industry} leaders are reducing DSO by 30%+",
                    body=(
                        "Hi {first_name},\n\n"
                        "Many {industry} finance leaders we work with have achieved 30%+ DSO reduction by shifting from "
                        "manual, spreadsheet-driven collections to AI-powered prioritization.\n\n"
                        "Our platform uses predictive analytics to identify which accounts need attention first, automates "
                        "routine dunning, and gives collectors a single workbench with everything they need -- invoices, "
                        "payment history, risk scores, and dispute context -- in one click.\n\n"
                        "Worth a quick conversation to see if this fits your roadmap?\n\n"
                        "Best,\n{sender_name}"
                    ),
                ),
                TemplateSetting(
                    id="order_to_cash", type="email", name="O2C Transformation",
                    subject="80-95% touchless order processing for {company_name}",
                    body=(
                        "Hi {first_name},\n\n"
                        "When purchase orders pile up and your team is re-keying them one by one, fulfillment waits, "
                        "revenue waits, and errors cascade into disputes.\n\n"
                        "Our autonomous order management agent captures POs from any channel (email, portals, scans), "
                        "validates them against ERP master data, and posts sales orders -- achieving 80-95% touchless "
                        "processing, 10x faster order management, and 90% fewer errors.\n\n"
                        "If accelerating your order-to-cash cycle is a priority, I'd welcome 15 minutes to show you how.\n\n"
                        "Best,\n{sender_name}"
                    ),
                ),
                # LinkedIn templates
                TemplateSetting(id="custom_linkedin", type="linkedin", name="AI-Generated Custom", message=""),
                TemplateSetting(
                    id="connection_request", type="linkedin", name="Connection Request",
                    message=(
                        "Hi {first_name}, I noticed {company_name} is in {industry}. We help enterprise AR teams reduce "
                        "DSO and gain real-time visibility across ERPs. Would love to connect and share some insights from "
                        "companies in your space."
                    ),
                ),
                TemplateSetting(
                    id="ar_pain_point", type="linkedin", name="AR Pain Point",
                    message=(
                        "Hi {first_name}, quick question -- is your team still pulling aging data from multiple systems? "
                        "Many {industry} finance leaders I speak with are consolidating AR visibility with AI. Happy to "
                        "share how others have tackled it."
                    ),
                ),
                TemplateSetting(
                    id="cash_recovery_li", type="linkedin", name="Cash Recovery",
                    message=(
                        "Hi {first_name}, we recently helped a {industry} company recover $10M+ in trapped AR cash in "
                        "7 days using AI. Open to a quick chat if you're exploring ways to accelerate cash flow?"
                    ),
                ),
                TemplateSetting(
                    id="follow_up", type="linkedin", name="Follow-Up",
                    message=(
                        "Hi {first_name}, following up on my previous message. Our AI platform gives AR teams a single "
                        "view of receivables across all ERPs, with automated collections and predictive risk scoring. "
                        "Worth a 15-min call to see if it fits your roadmap?"
                    ),
                ),
            ]
            db.add_all(templates)
            db.commit()

        # ---- App Settings ---------------------------------------------------
        if db.query(AppSetting).filter_by(key="company_profile").count() == 0:
            db.add(AppSetting(
                key="company_profile",
                value=_json.dumps({
                    "name": "Emagia",
                    "tagline": "Enterprise Autonomous Finance for Order-to-Cash",
                    "founded": "2005",
                    "headquarters": "Santa Clara, CA",
                    "ceo": "Veena Gundavelli",
                    "website": "https://www.emagia.com",
                    "stats": {
                        "ar_processed": "$900B+",
                        "countries": "90",
                        "languages": "25",
                        "years": "15+",
                        "connected_banks": "170+",
                        "customers": "1000+",
                    },
                    "recognition": [
                        "Gartner Magic Quadrant Visionary for Invoice-to-Cash Applications",
                        "CNBC Top 200 Fintech Companies",
                        "Everest Group O2C PEAK Matrix Leader 2025",
                        "The Silicon Review - Leading Company in AI-Driven Receivables Intelligence",
                    ],
                    "key_outcomes": {
                        "current_ar": "90%+",
                        "auto_cash_application": "95%+",
                        "credit_cycle_acceleration": "80%+",
                        "dso_reduction": "30%+",
                        "fte_redeployment": "50%+",
                        "customer_onboarding_speed": "75% faster",
                    },
                    "target_industries": [
                        "Consumer Packaged Goods", "Logistics & Transportation",
                        "Manufacturing", "Medical Devices", "Oil & Gas",
                        "Telecom & IT", "Insurance", "Healthcare", "Staffing",
                        "Media & Entertainment",
                    ],
                    "target_titles": [
                        "CFO", "VP Finance", "Controller", "Treasury Manager",
                        "Credit Manager", "AR Manager", "AP Manager",
                        "O2C Process Owner", "Director Shared Services",
                        "VP Global Business Services",
                    ],
                    "erp_integrations": [
                        "SAP", "Oracle", "NetSuite", "JD Edwards",
                        "PeopleSoft", "MS Dynamics", "Workday",
                    ],
                }),
            ))
            db.commit()

        if db.query(AppSetting).filter_by(key="icp_config").count() == 0:
            db.add(AppSetting(
                key="icp_config",
                value=_json.dumps({
                    "target_industries": [
                        "Financial Services", "Manufacturing", "Consumer Packaged Goods",
                        "Healthcare", "Logistics & Transportation", "Medical Devices",
                        "Oil & Gas", "Telecom & IT",
                    ],
                    "target_company_sizes": ["500-1000", "1000-5000", "5000-10000", "10000+"],
                    "target_titles": [
                        "CFO", "VP Finance", "Controller", "AR Manager",
                        "Credit Manager", "Treasury Manager", "O2C Process Owner",
                        "Director Shared Services",
                    ],
                    "intent_keywords": [
                        "accounts receivable", "AR automation", "DSO reduction",
                        "cash application", "collections automation", "credit risk",
                        "deductions management", "order-to-cash", "O2C", "receivables",
                        "cash flow forecasting", "invoice processing", "payment reconciliation",
                        "ERP integration", "bad debt", "working capital", "dunning",
                        "lockbox", "cash posting", "unapplied cash", "aging report",
                        "credit scoring", "touchless processing", "autonomous finance",
                    ],
                }),
            ))
            db.commit()

    finally:
        db.close()

_seed_defaults()

app = FastAPI(
    title="Sales Command Center API",
    description="Production-grade multi-agent system for LinkedIn, Email, and Intent-based outreach",
    version="1.0.0",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Correlation ID middleware
@app.middleware("http")
async def add_correlation_id(request: Request, call_next):
    correlation_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    request.state.correlation_id = correlation_id
    response = await call_next(request)
    response.headers["X-Request-ID"] = correlation_id
    return response

# Include routers
app.include_router(agents.router, prefix="/api/v1/agents", tags=["agents"])
app.include_router(prospects.router, prefix="/api/v1/prospects", tags=["prospects"])
app.include_router(campaigns.router, prefix="/api/v1/campaigns", tags=["campaigns"])
app.include_router(intent_search.router, prefix="/api/v1/intent", tags=["intent"])
app.include_router(csv_upload.router, prefix="/api/v1/csv", tags=["csv"])
app.include_router(gmail_auth.router, prefix="/api/v1/gmail", tags=["gmail"])
app.include_router(saved_prospects.router, prefix="/api/v1/saved-prospects", tags=["saved-prospects"])
app.include_router(calendly.router, prefix="/api/v1/calendly", tags=["calendly"])
app.include_router(settings_routes.router, prefix="/api/v1/settings", tags=["settings"])
app.include_router(lead_generation.router, prefix="/api/v1/lead-gen", tags=["lead-generation"])
app.include_router(dashboard_routes.router, prefix="/api/v1/dashboard", tags=["dashboard"])


@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "Sales Command Center API",
        "version": "1.0.0",
        "llm_provider": settings.llm_provider,
        "ollama_model": settings.ollama_model,
    }


@app.get("/health")
async def health():
    """Detailed health check"""
    return {
        "status": "healthy",
        "database": "connected",
        "llm_provider": settings.llm_provider,
        "ollama_model": settings.ollama_model,
        "gmail_configured": bool(settings.google_oauth_client_id),
        "search_configured": bool(settings.google_api_key and settings.google_search_cx),
    }

# Simple metrics endpoint (in-memory counters placeholder)
metrics_counters = {
    "requests_total": 0,
    "errors_total": 0,
}

@app.middleware("http")
async def metrics_middleware(request: Request, call_next):
    metrics_counters["requests_total"] += 1
    response = await call_next(request)
    if response.status_code >= 500:
        metrics_counters["errors_total"] += 1
    return response

@app.get("/metrics")
async def metrics():
    return metrics_counters
