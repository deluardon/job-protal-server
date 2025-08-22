const express = require("express");
const cors = require("cors");
const app = express();
require("dotenv").config();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("hello for the job from sky");
});

// mongodb connection
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.snrtqlk.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // Connect the client to the server
    await client.connect();
    await client.db("admin").command({ ping: 1 });
    console.log("✅ Connected to MongoDB!");

    // collections
    const jobCollection = client.db("jobbox").collection("job");
    const jobApplicationCollection = client
      .db("jobbox")
      .collection("job-application");

    // --- Get all jobs ---
    app.get("/jobs", async (req, res) => {
      const result = await jobCollection.find().toArray();
      res.send(result);
    });

    // --- Get single job by ID ---
    app.get("/jobs/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await jobCollection.findOne(query);
      res.send(result);
    });


    app.post("/jobs",async(req,res)=>{
      const newJob=req.body;
      const result=await jobCollection.insertOne(newJob);
      res.send(result);
    })

    // --- Get all job applications by user email ---
    app.get("/job-application", async (req, res) => {
      const email = req.query.email;
      let query = {};

      if (email) {
        query = { email: email };
      }

      const result = await jobApplicationCollection.find(query).toArray();

      // loop kore job details attach kora
      for (const application of result) {
        if (application.jobId) {
          const job = await jobCollection.findOne({
            _id: new ObjectId(application.jobId),
          });

          if (job) {
            application.jobTitle = job.title;
            application.company = job.company;
            application.location = job.location; // চাইলে extra field ও যোগ করতে পারো
            application.jobType = job.jobType;
            application.jobDescription = job.jobDescription;
            application.jobRequirements = job.jobRequirements;
            application.jobResponsibility = job.jobResponsibility;
            application.jobBenefits = job.jobBenefits;
            application.jobSalary = job.jobSalary;
            application.contactEmail = job.contactEmail;
            application.contactPhone = job.contactPhone;
            application.contactAddress = job.contactAddress;
            application.jobStatus = job.jobStatus;
            application.jobPostingDate = job.jobPostingDate;
            application.jobClosingDate = job.jobClosingDate;
            application.company_logo = job.company_logo;
            application.category = job.category;
          }
        }
      }

      res.send(result);
    });


    // ei jai ga the ke 
   app.delete("/job-application/:id", async (req, res) => {
  const id = req.params.id;
  try {
    const result = await jobApplicationCollection.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 1) {
      res.json({ message: "Deleted successfully" }); // JSON format
    } else {
      res.status(404).json({ message: "Application not found" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});



    // --- Apply for a job (insert new application) ---
    app.post("/job-application", async (req, res) => {
      const job = req.body;
      const result = await jobApplicationCollection.insertOne(job);
      console.log("Inserted ID:", result.insertedId);
      res.send(result);
    });
  } finally {
    // client.close() দিলে server বন্ধ হয়ে যাবে, তাই open রাখলাম
  }
}
run().catch(console.dir);

app.listen(port, () => {
  console.log(`🚀 Server is running on port: ${port}`);
});
