import { analyzeResume, embedSkills } from "./analysisClient";
import { useState } from "react";
import { Link } from "react-router-dom";  
import { supabase } from "./supabaseClient";

const DashboardNav = ({ session, error, setError, maxFileSizeMB, setResumes}) => {

    const [uploading, setUploading] = useState(null);

    const clean = (s) => {
    return s.toLowerCase().replace(/[^a-z0-9._-]+/g,"-").replace(/-+/g,"-")
        .replace(/^-+|-+$/g,"");
    }

    const fileToBase64 = async (file) => {
    
        const buf = await file.arrayBuffer();
        let bin = "";
        const bytes = new Uint8Array(buf);
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin); // returns base64 string WITHOUT "data:...;base64," prefix
    }

    const onFileChosen = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";

        if (!file) {
            return
        }

        if (!(file instanceof Blob)) {
            setError("Selected item isn't a real file. Please pick a PDF.");
            return;
        }

        const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"); 

        if (!isPdf) {
            setError("Please upload a PDF file.");
            return;
        }

        if (file.size > maxFileSizeMB * 1024 * 1024) {
            setError(`File to large. Max size is ${maxFileSizeMB} MB.`);
            return;
        }

        setError(null);
        setUploading(true); 

        try {
            const { score, skills } = await analyzeResume(await fileToBase64(file));
            const embeddedSkills = await embedSkills(skills);

            // create unique path for each file
            const unique  = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2,6); 
            const path = `${session.user.id}/${unique}-${clean(file.name)}`;

            const { error : uploadError } = await supabase.storage.from("resumepdfs")
                .upload(path, file, { 
                    contentType : file.type || "application/pdf"
                });

            if (uploadError) {
                throw uploadError;
            }

            const { data : updated, error : updateError } = await supabase.from("Resumes")
                .insert([{
                    user_id: session.user.id,
                    title: file.name,
                    file_path: path,
                    analysis_status: "complete",
                    score,
                    skills_vec: embeddedSkills[0],
                    experience_vec: embeddedSkills[1],
                    education_vec: embeddedSkills[2]
                }])
                .select("id,title,file_path,created_at,analysis_status,score")
                .single();
            
            if (updateError) {
                throw updateError;
            }

            setResumes((prev) => [updated, ...prev]);


        } catch (err) {
            setError(err.message || "Upload Failed.");
        } finally {
            setUploading(false);
        }
    }

    return (
        <header className="nav">
            <div className="brand">
                <span className="text">AI Resume Evaluator</span>
            </div>

            <div className="actions">
                <Link className="button-ghost" to="/match">
                    Match a Job to a Resume
                </Link>

                <input 
                    id="resume-input"
                    type="file"
                    accept=".pdf,application/pdf"
                    className="visually-hidden"
                    onChange={onFileChosen}
                    disabled={uploading}
                />

                <label className="button-primary" htmlFor="resume-input">
                    {uploading ? "Uploading..." : "Upload Resume"}
                </label>
            </div>
        </header>
    )


}

export default DashboardNav; 