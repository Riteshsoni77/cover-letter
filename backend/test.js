
import { ChatGroq } from "@langchain/groq";
import { ChromaClient } from "chromadb";
import { DefaultEmbeddingFunction } from "@chroma-core/default-embed";
import "dotenv/config";

const chromaClient = new ChromaClient({
    path: process.env.CHROMA_URL || "http://localhost:8000",
});

const embeddingFunction = new DefaultEmbeddingFunction();


const llm = new ChatGroq({
    model: process.env.GROQ_MODEL,
    temperature: 0,
    max_tokens: 1024,
});

//  Test Groq

try {
    console.log("\nTesting Groq...");

    const response = await llm.invoke([
        {
            role: "system",
            content: "Translate the user's English sentence into Hindi.",
        },
        {
            role: "user",
            content: "I love programming.",
        },
    ]);

    console.log("Groq Status: SUCCESS");
    console.log("Groq Response:", response.content);

} catch (error) {
    console.error("Groq Status: FAILED");
    console.error(error.message);
}

//  Test Local ChromaDB

try {
    console.log("\nTesting Local ChromaDB...");

    const collection = await chromaClient.getOrCreateCollection({
        name: "my_collection",
        embeddingFunction,
    });

    console.log("Collection created successfully!");

    await collection.upsert({
        ids: ["id1", "id2"],
        documents: [
            "This is a document about Delhi",
            "This is a document about America",
        ],
    });

    console.log("Documents inserted successfully!");

    const results = await collection.query({
        queryTexts: ["Tell me about Thomas Jefferson"],
        nResults: 2,
    });

    console.log("ChromaDB Status: SUCCESS");
    console.log("ChromaDB Results:", results.documents);

} catch (error) {
    console.error("ChromaDB Status: FAILED");
    console.error(error.message);
}

