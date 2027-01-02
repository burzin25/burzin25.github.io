// Single source of truth for everything shown on the site and the résumé page.
// Only results marked Verified in the master résumé appear here. Results are stated as percentages.
import type { ThumbKey } from "../components/thumbs";

export type Category = "featured" | "ai" | "cv" | "data";
export type Work = {
  thumb: ThumbKey;
  hasRepo: boolean;
  href?: string;
  demo?: string;
  preview?: string;
  cats: Category[];
  meta: string;
  title: string;
  outcome: string;
  blurb?: string;
  stat?: { n: string; t: string };
  role?: string;
  tags: string[];
  name: string;
  highlights: string[];
  note?: string;
};

export const tabs: { id: Category; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "ai", label: "AI and LLM" },
  { id: "cv", label: "Computer vision" },
  { id: "data", label: "Data and analytics" },
];

export const works: Work[] = [
        { thumb: 'Sap', hasRepo: false, demo: 'sap/', preview: 'sap', cats: ['featured', 'data'], meta: 'Wieland · 2024 to now', title: 'SAP production data automation', blurb: 'A Python app that updates the daily production dashboard, so nobody copies and pastes from SAP.', stat: { n: '88%', t: 'less time on the daily data update' }, outcome: 'Daily data update cut by 88%', tags: ['Python', 'SAP GUI Scripting', 'pytest'], name: 'SAP production data automation', highlights: ['Cut the daily production data update by about 88%', 'Operators run it themselves, packaged with PyInstaller', 'A DNS check I added cut time lost to recurring tool failures by about 98%'], note: 'Employer work, so results are shown as percentages. The demo runs on invented data and shows no code or screens from the real app.' },
        { thumb: 'Rag', hasRepo: true, href: 'https://github.com/burzin25/docmind', demo: 'docmind/', preview: 'docmind', cats: ['featured', 'ai'], meta: 'Personal project · 2026', title: 'DocMind: cited answers over your PDFs', blurb: 'Ask questions about your PDFs and get answers that cite the exact passage.', stat: { n: '47% → 70%', t: 'right passage in the top 5, after a re-read step' }, outcome: 'A re-reading step lifted the right-passage hit rate from 47% to 70% on a 30-question test', tags: ['BM25', 'FAISS', 'Cross-encoder'], name: 'DocMind', highlights: ['Right passage in the top 5 rose from 47% to 70% on a 30-question test, after adding a re-read step', 'Four setups compared side by side: keywords, meaning, merged, merged + re-read', 'Keyword search alone also scores 70% on this set, so the gain is over the merged baseline'] },
        { thumb: 'Anomaly', hasRepo: true, href: 'https://github.com/burzin25/metal_nut_defect_detection', cats: ['featured', 'cv'], meta: 'Personal project · 2026', title: 'Finds defective metal nuts after seeing only good ones', blurb: 'A vision model learns what a good part looks like, then flags anything that differs and shows where.', stat: { n: '91 of 93', t: 'defective nuts caught, with 0 false alarms' }, outcome: 'Tested on 93 defective and 22 good nuts', tags: ['PyTorch', 'PatchCore', 'Streamlit'], name: 'Metal nut defect detection', highlights: ['Caught 91 of 93 defective nuts and flagged 0 of 22 good ones', 'Image AUROC 0.997, pixel AUROC 0.969', 'Learns from good parts only, then draws a heatmap on the flaw'], note: 'Data: MVTec AD, licensed CC BY-NC-SA 4.0.', demo: 'anomaly/', preview: 'nut' },
        { thumb: 'Ops', hasRepo: true, href: 'https://github.com/burzin25/Autonomous-Manufacturing-Intelligence-Platform', demo: 'ops/', preview: 'ops', cats: ['featured', 'ai'], meta: 'Personal project · 2026', title: 'Energy and Ops Investigator: ask a plant question in plain English', blurb: 'An AI plans the steps and writes the report. Python does all the math.', outcome: 'An LLM plans and writes. Python does all the math.', tags: ['OpenAI Agents', 'pandas', 'Gradio'], name: 'Energy and Ops Investigator', highlights: ['An LLM plans the steps and writes the report; Python does all the math', 'Ranks the 5 biggest spikes across 35,040 readings with a robust z-score', 'Warns when a link is association, not cause, and when two columns are near copies', '40 tests, with CI on Python 3.10 to 3.12'], note: 'The demo replays recorded runs. Data: UCI Steel Industry Energy, CC BY 4.0.' },
        { thumb: 'Vision', hasRepo: false, cats: ['cv'], meta: 'Wieland · 2024 to now · in validation', title: 'Machine vision inspection for copper tubes', blurb: 'Cameras and software give a good or bad verdict on each copper tube.', stat: { n: '95%+', t: 'faster verdict than the old test' }, outcome: 'A good or bad verdict over 95% faster than the old test', tags: ['Machine vision', 'Roboflow', 'Optics design'], name: 'Copper tube vision inspection', highlights: ['Good or bad verdict over 95% faster than the old test', 'Led the design: telecentric optics, custom fixtures and Roboflow', 'Now in validation, with recommendations to other plants'], note: 'Employer work, so results are shown as percentages and details are private.' },
        { thumb: 'Tpl', hasRepo: true, href: 'https://github.com/ME-453-Data-Science-in-Manufacturing-QC/ME453-Final-Project', cats: ['cv'], meta: 'Team project · UIUC · 2023', role: 'My part: the algorithm, from start to end', title: 'Quality checks for micro-printed structures', blurb: 'A neural network grades printed micro-structures and maps damage across a whole plate.', outcome: 'A CNN sorts four quality classes and maps damage across a printed plate', tags: ['Keras', 'CNN', 'Data augmentation'], name: 'Micro-print quality checks', highlights: ['A CNN sorts printed structures into four quality classes', 'Maps damage across a whole printed plate', 'My part: the algorithm, from start to end, in a UIUC team project'], demo: 'tpl/', preview: 'plate' },
        { thumb: 'Dash', hasRepo: false, cats: ['data'], meta: 'Wieland · 2024 to now', title: 'Power BI reporting for 8 departments', blurb: '15 reports for eight departments, built in Power BI on Databricks data.', stat: { n: '30+', t: 'people open these reports every week' }, outcome: '15 reports, 30+ weekly viewers', tags: ['Power BI', 'Databricks', 'DAX'], name: 'Power BI reporting', highlights: ['15 reports for 8 departments', '30+ people open them every week', 'Built on Azure Databricks data, with DAX and semantic models'], note: 'Employer work, so details are private.' },
        { thumb: 'Review', hasRepo: true, href: 'https://github.com/burzin25/CodeSage', cats: ['ai'], meta: 'Personal project · 2026', title: 'CodeSage: AI code review in one paste', blurb: 'Paste code and get a review for bugs, security, complexity and refactors.', outcome: 'Bugs, security, complexity and refactors, run in parallel', tags: ['LangChain', 'Groq', 'LangSmith'], name: 'CodeSage', highlights: ['Paste code and get a review for bugs, security, complexity and refactors', 'The four checks run in parallel', 'Runs are traced in LangSmith'] },
        { thumb: 'Sales', hasRepo: true, href: 'https://github.com/burzin25/ai_sales_development_rep_orchestrator', cats: ['ai'], meta: 'Personal project · 2026', title: 'Multi-agent sales email drafter', blurb: 'Three AI agents each write a sales email, and a fourth chooses the strongest.', outcome: 'Three agents draft, a manager agent picks the best', tags: ['OpenAI Agents', 'Streamlit', 'Resend'], name: 'Sales email drafter', highlights: ['Three agents each draft a sales email', 'A manager agent picks the strongest', 'Built with the OpenAI Agents SDK and a Streamlit front end'] },
        { thumb: 'Loop', hasRepo: true, href: 'https://github.com/burzin25/insight-loop', demo: 'loop/', preview: 'loop', cats: ['ai'], meta: 'Personal project · 2026', title: 'InsightLoop: an agent loop from scratch', blurb: 'An AI agent built from scratch, to show how think, act, observe, repeat really works.', outcome: 'Think, act, observe, repeat in 25 lines of plain Python, with tests', tags: ['OpenAI', 'Tool calling', 'Streamlit'], name: 'InsightLoop', highlights: ['Think, act, observe, repeat, in about 25 lines of plain Python', 'Step through the loop yourself in the demo', 'Has tests, and no agent framework'] },
        { thumb: 'Chat', hasRepo: true, href: 'https://github.com/burzin25/chat-with-any-website', cats: ['ai'], meta: 'Personal project · 2026', title: 'Chat with any website', blurb: 'Paste a link, ask follow-up questions, and get answers taken from that page.', outcome: 'Paste a URL, ask follow-ups, get answers from that page', tags: ['LangChain', 'Chroma', 'Groq'], name: 'Chat with any website', highlights: ['Paste a link, ask follow-up questions', 'Answers come from that page, retrieved from a Chroma store', 'Runs on a Groq-hosted model'] },
        { thumb: 'Print', hasRepo: false, cats: ['cv'], meta: 'Project · 2023', title: 'Flaw detection for 3D prints', blurb: 'A model that spots flaws in 3D prints so bad ones are caught early.', stat: { n: '62%', t: 'less waste from bad prints' }, outcome: '87% accuracy, 62% less bad-print waste', tags: ['PyTorch', 'YOLOv5', 'ResNet'], name: '3D print flaw detection', highlights: ['87% accuracy at spotting flawed prints', '62% less waste from bad prints', 'Built with YOLOv5 and ResNet in PyTorch'] },
        { thumb: 'Churn', hasRepo: true, href: 'https://github.com/burzin25/Predicting-Customer-Churn-in-Subscription-Services', cats: ['data'], meta: 'Project · 2024', title: 'Subscriber churn prediction', blurb: 'Predicts which subscribers are likely to cancel, so they can be contacted first.', stat: { n: '~90%', t: 'of cancelling users caught, with few false alarms' }, outcome: 'Precision and recall both near 90% on held-out users', tags: ['Keras', 'scikit-learn', 'KKBox data'], name: 'Subscriber churn prediction', highlights: ['Precision and recall both near 90% on held-out users', 'Trained on KKBox subscription data', 'Built with Keras and scikit-learn'] }
      ];

export const steps = [
        { n: '01', t: 'Go to the source', d: 'Work beside the operators who live with the problem.' },
        { n: '02', t: 'Define the metric', d: 'Agree on what is counted and who owns the number.' },
        { n: '03', t: 'Build and validate', d: 'Test on data the model never saw. Reconcile to the source.' },
        { n: '04', t: 'Put it in their hands', d: 'Packaged tools and dashboards that non-technical staff run.' },
        { n: '05', t: 'Hand it over', d: 'Documentation, named owners and training.' }
      ];

export const jobs: { dates: string; role: string; org: string; points: string[] }[] = [
        {"dates": "Jun 2024 to now", "role": "Data Scientist and Automation Engineer", "org": "Wieland · Wheeling, IL", "points": ["Led design of an offline machine vision system for copper tubes (telecentric optics, custom fixtures, Roboflow), delivering verdicts over 95% faster and earning recommendations to other plants.", "Automated daily SAP reporting by building a Python app (SAP GUI Scripting, pandas, PyInstaller) that operators run themselves, cutting the data update about 88%.", "Diagnosed recurring SAP tool failures by tracing VPN errors to the real backend hostname, then added a DNS check in Python that cut failure time about 98%.", "Owned plant KPI reporting by building Power BI reports for 8 departments on Azure Databricks data (DAX, semantic models), now read weekly by 30+ people.", "Drove the plant's first end-to-end data and vision program, coordinating vendors, engineering and leadership, and mentoring 4 engineers and interns."]},
        {"dates": "Jun 2023 to May 2024", "role": "Geospatial Analyst Intern", "org": "University of Illinois Facilities and Services", "points": ["Streamlined cross-department decisions by building KPI-driven Power BI dashboards that cut decision time 70%.", "Spearheaded a campus-wide waste initiative that raised program efficiency 30% and recyclable collection 15%."]},
        {"dates": "Mar to Jul 2022", "role": "Marketing Data Scientist", "org": "Balaji Telefilms · Mumbai", "points": ["Lifted sales conversions 20% by segmenting customers with logistic regression so marketing could target offers.", "Reduced customer attrition from 12% to 7% by training a gradient boosting churn model (86% accurate) that flags at-risk customers.", "Accelerated reporting 80% by designing an AWS data pipeline (Kinesis, Glue, S3)."]},
        {"dates": "Aug 2019 to Jul 2021", "role": "Manufacturing Data Scientist", "org": "Scott Poonawala · Daman, India", "points": ["Shortened production cycle time 33% by building and deploying 3 predictive models.", "Secured an R&D grant project that cut errors 13% and delivered annual manufacturing cost savings.", "Designed machine parts in Siemens NX with GD&T drawings, working with machinists on what each machine could make."]}
      ];

export const learn = [
        { k: 'Education', t: 'MS Information Management, UIUC', d: 'Data Science and ML, 2022 to 2024' },
        { k: 'Education', t: 'BE Mechanical Engineering, Pune', d: '2014 to 2018' },
        { k: 'Certification', t: 'Microsoft Azure Fundamentals', d: 'Verify on Microsoft Learn', href: 'https://learn.microsoft.com/en-us/users/burzinwadia-6705/credentials/ea9430edb7d7002c' }
      ];

export const skills = [
        { title: 'GenAI and LLM', line: 'RAG with hybrid search and reranking, LLM agents and tool calling, OpenAI Agents SDK, LangChain, CrewAI, FAISS, Chroma, sentence-transformers, LangSmith tracing, retrieval evaluation' },
        { title: 'Machine vision', line: 'PyTorch, PatchCore anomaly detection, YOLOv5, ResNet, Roboflow, CLAHE, FFT, blob analysis, telecentric optics, lighting design, camera selection' },
        { title: 'Data, ML and cloud', line: 'Azure Databricks, Delta Lake, Power BI (DAX, Power Query), SQL Server, scikit-learn, gradient boosting, AWS (Kinesis, Glue, S3)' },
        { title: 'Automation and software', line: 'Python, PyQt5, SAP GUI Scripting, Selenium, pandas, openpyxl, pytest, PyInstaller, Streamlit, Gradio, GitHub Actions' },
        { title: 'Mechanical design', line: 'Siemens NX, GD&T, fixture design, 3D-printed enclosures' }
      ];

export const resumeProjects = [
        {"title": "Flaw detection for 3D prints", "href": "https://github.com/burzin25", "line": "Built a flaw detector (PyTorch, YOLOv5, ResNet) that cut bad-print waste 62% at 87% accuracy."},
        {"title": "Energy and Ops Investigator", "href": "https://github.com/burzin25/Autonomous-Manufacturing-Intelligence-Platform", "line": "Created a plant Q&A tool where an LLM plans and pandas computes every number (OpenAI Agents SDK, Gradio)."},
        {"title": "DocMind", "href": "https://github.com/burzin25/docmind", "line": "Engineered cited PDF answers with BM25, FAISS and cross-encoder reranking (Streamlit)."},
        {"title": "Defect detection from good parts only", "href": "https://github.com/burzin25/metal_nut_defect_detection", "line": "Developed PatchCore anomaly detection trained on good parts only, reaching 0.997 image AUROC on MVTec metal nuts (PyTorch, Streamlit)."}
      ];

export const links = {
  email: "burzin@live.com",
  linkedin: "https://linkedin.com/in/burzinwadia",
  github: "https://github.com/burzin25",
  booking: "https://calendly.com/burzinwadia25/30min",
};

export type ImpactVisual =
  | { kind: 'bars'; axis: string; rows: { label: string; v: number; text: string }[] }
  | { kind: 'donut'; value: number; total: number; caption: string }
  | { kind: 'dots'; n: number; caption: string };

export const impactDomains = ['Computer Vision', 'Industrial Automation', 'Data Engineering', 'Analytics', 'Machine Learning', 'GenAI'] as const;
export type ImpactDomain = (typeof impactDomains)[number];

export const impact: { domain: ImpactDomain; source: string; kpi: string; caption: string; visual: ImpactVisual; demo?: string }[] = [
  { domain: 'Industrial Automation', source: 'Wieland', kpi: '95%+', caption: 'faster good or bad verdict on copper tubes, with an offline machine vision station', visual: { kind: 'bars', axis: 'Time to a verdict, before = 100', rows: [{ label: 'Before', v: 100, text: '100' }, { label: 'After', v: 5, text: 'under 5' }] } },
  { domain: 'Computer Vision', source: 'Personal project', kpi: '91 of 93', caption: 'defective metal nuts caught, with 0 of 22 good parts flagged', visual: { kind: 'donut', value: 91, total: 93, caption: 'caught' }, demo: 'anomaly/' },
  { domain: 'Data Engineering', source: 'Wieland', kpi: '88%', caption: 'less time for the daily SAP data update, now run by operators', visual: { kind: 'bars', axis: 'Time per update, before = 100', rows: [{ label: 'Before', v: 100, text: '100' }, { label: 'After', v: 12, text: '12' }] } },
  { domain: 'Data Engineering', source: 'Balaji Telefilms', kpi: '80%', caption: 'faster reporting after building an AWS data pipeline', visual: { kind: 'bars', axis: 'Reporting time, before = 100', rows: [{ label: 'Before', v: 100, text: '100' }, { label: 'After', v: 20, text: '20' }] } },
  { domain: 'Analytics', source: 'Wieland', kpi: '30+', caption: 'people read my Power BI reports every week, across 8 departments', visual: { kind: 'dots', n: 30, caption: 'One dot is one weekly reader' } },
  { domain: 'Analytics', source: 'UIUC internship', kpi: '70%', caption: 'less time to decide, with KPI dashboards in Power BI', visual: { kind: 'bars', axis: 'Time to decide, before = 100', rows: [{ label: 'Before', v: 100, text: '100' }, { label: 'After', v: 30, text: '30' }] } },
  { domain: 'Machine Learning', source: 'Scott Poonawala', kpi: '33%', caption: 'shorter production cycle from 3 deployed predictive models', visual: { kind: 'bars', axis: 'Cycle time, before = 100', rows: [{ label: 'Before', v: 100, text: '100' }, { label: 'After', v: 67, text: '67' }] } },
  { domain: 'GenAI', source: 'Personal project', kpi: '70%', caption: 'right passage in the top 5, up from 47% after adding a re-read step', visual: { kind: 'bars', axis: 'Hit rate on a 30-question test', rows: [{ label: 'Before', v: 47, text: '47%' }, { label: 'After', v: 70, text: '70%' }] }, demo: 'docmind/' }
];

// Certificates shown as badges in the carousel. To add one, append an item here.
// Optional image: drop the file in public/certs/ and set image to "certs/<file>" so the pop-up shows it.
export type CertBrand = {
  /** CSS background for the tile, e.g. a gradient in the issuer's colours */
  bg: string;
  /** text colour on the tile */
  fg: string;
  /** two darker shades of the background, used for the 3D edge */
  edge: string;
  edge2: string;
  /** "microsoft" draws the built-in logo; otherwise a path under public/, e.g. "certs/logos/aws.svg" */
  logo: string;
};

export type Cert = {
  id: string;
  title: string;
  issuer: string;
  date: string;
  tone: 'ink' | 'sky' | 'slate' | 'sage';
  /** issuer look: colours and logo. Optional; without it the tile uses the site palette */
  brand?: CertBrand;
  /** small line above the title, e.g. the issuer's own programme name */
  eyebrow?: string;
  image?: string;
  alt?: string;
  href?: string;
};

export const certs: Cert[] = [
  {
    id: 'azure-fundamentals',
    title: 'Azure Fundamentals',
    issuer: 'Microsoft',
    date: 'Nov 2025',
    tone: 'ink',
    eyebrow: 'Microsoft Certified',
    brand: {
      bg: 'linear-gradient(150deg, #2b95e6 0%, #0078D4 48%, #005a9e 100%)',
      fg: '#ffffff',
      edge: '#00457d',
      edge2: '#00365f',
      logo: 'microsoft'
    },
    href: 'https://learn.microsoft.com/en-us/users/burzinwadia-6705/credentials/ea9430edb7d7002c'
  }
];
