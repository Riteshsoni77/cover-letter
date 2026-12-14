import express from "express";
import "dotenv/config";
import { ChatGroq } from "@langchain/groq";
import { CheerioWebBaseLoader } from "@langchain/community/document_loaders/web/cheerio";
import { PromptTemplate } from "@langchain/core/prompts";
import { JsonOutputParser } from "@langchain/core/output_parsers";


const app = express();



function createLlm() {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  const model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";

  if (!apiKey) {
    throw new Error("Missing GROQ_API_KEY environment variable");
  }

  return new ChatGroq({
    apiKey,
    model,
    temperature: 0,
    maxTokens: 1200,
  });
}

const jobExtractionPrompt = PromptTemplate.fromTemplate(`

        ### SCRAPED TEXT FROM WEBSITE:
        {page_data}
        ### INSTRUCTION:
        The scraped text is from the career's page of a website.
        Your job is to extract the job postings and return them in JSON format containing the 
        following keys: "role", "experience", "skills" and "description".
        Keep "description" under 80 words.
        Only return the valid JSON.
        ### VALID JSON (NO PREAMBLE):    
        
`);


app.get("/getjobdata", async (req, res) => {
  try {
    const url = req.query.url;

    if (!url) {
      return res.status(400).json({
        error: "Missing url parameter"
      });
    }

    const loader = new CheerioWebBaseLoader(url);

    const docs = await loader.load();
    const pageData = docs[0]?.pageContent.replace(/\s+/g, " ").trim();
    if (!pageData) {
      return res.status(422).json({ error: "No text found on page" });
    }

    const chain = jobExtractionPrompt
      .pipe(createLlm())
      .pipe(new JsonOutputParser());

    const result = await chain.invoke({ page_data: pageData.slice(0, 8000) });

    const jobs = [result].flat().filter((job) => job?.role);
    const job = jobs[0];
    if (!job?.role) {
      return res.status(422).json({ error: "No job found" });
    }

    return res.status(200).json({ success: true, data: job });

  } catch (error) {
    console.error("Error fetching job data:", error);

    return res.status(500).json({
      error: "Failed to fetch job data"
    });
  }
});





app.get("/", (req, res) => {
  res.send("Hello World");
})






app.listen(3000, () => {
  console.log("Server is running on port 3000");
});
