import express from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import dotenv from "dotenv";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.API_KEY,
  api_secret: process.env.API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "uploads",
    allowed_formats: ["jpg", "png", "jpeg", "pdf"],
    resource_type: "auto",
  },
});

const upload = multer({ storage });

app.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(404).json({ error: "File not uploaded" });
  }

  res.json({
    message: "File uploaded successfully",
    url: req.file.path || req.file.secure_url,
    public_id: req.file.filename || req.file.public_id,
    format: req.file.format,
    bytes: req.file.bytes,
  });
});

app.post("/multiple-upload", upload.array("files", 5), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(404).json("files not uploaded");
  }

  const fileUploads = req.files.map((file) => ({
    url: file.path || file.secure_url,
    public_id: file.filename || file.public_id,
    format: file.format,
    bytes: file.bytes,
  }));

  res.json({
    message: "file uploaded successfully",
    files: fileUploads,
  });
});

app.delete("/delete-file", async (req, res) => {
  try {
    const { public_id } = req.body;

    if (!public_id) {
      return res.status(400).json({ error: "public_id is required" });
    }

    const result = await cloudinary.uploader.destroy(public_id);

    if (result.result === "ok") {
      return res.status(200).json({ message: "File deleted successfully" });
    } else if (result.result === "not found") {
      return res.status(404).json({ error: "No file uploaded on cloudinary" });
    } else {
      return res.status(500).json({ error: "Something went wrong", result });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/update-file", upload.single("file"), async (req, res) => {
  try {
    const { old_public_id } = req.body;

    if (!req.file) {
      return res.status(404).json({ error: "File not uploaded" });
    }

    if (old_public_id) {
      await cloudinary.uploader.destroy(old_public_id);
    }

    const newFile = {
      url: req.file.path || req.file.secure_url,
      public_id: req.file.filename || req.file.public_id,
      format: req.file.format,
      bytes: req.file.bytes,
    };

    res.json({
      message: "File updated successfully",
      newFile,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log("Server is live at port ", PORT));
