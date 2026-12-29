import { extractSections, embedSkills, rankResumes } from "./analysisClient";
import { useState } from "react";
import { supabase } from "./supabaseClient";
import "./JobMatchPage.css";
import { useNavigate } from "react-router-dom";

const signedPdfUrl = async (file_path) => {
  if (!file_path) return null;
  const key = String(file_path).replace(/^\/+/, "");
  const { data, error } = await supabase.storage
    .from("resumepdfs")
    .createSignedUrl(key, 60 * 60);
  if (error) throw error;
  return data?.signedUrl || null;
}

const JobMatch = ({session}) => {
  const navigate = useNavigate();
  const userId = session.user.id;

  const [jd, setJd] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);

  const [extracted, setExtracted] = useState(null);
  const [scored, setScored] = useState([]);
  const [best, setBest] = useState(null); 
  
  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setExtracted(null);
    setScored([]);
    setBest(null);

    try {
      setRunning(true);

      const sections = await extractSections(jd);
      setExtracted(sections);

      const embeddedSkills = await embedSkills(sections);

      const { data : rows, error: readError } = await supabase.from("Resumes")
        .select("id,title,file_path,user_id,skills_vec,experience_vec,education_vec")
        .eq("user_id", userId);
      
      if (readError) throw readError; 

      if (!rows?.length) {
        setError("No resumes found for user");
        setRunning(false);
        return;
      }

      const scoredRows = rankResumes(rows, embeddedSkills);
      if (!scoredRows.length) {
        throw new Error("No compatible resume embeddings found. Please upload a resume again.");
      }
      setScored(scoredRows);

      const top = scoredRows[0];
      const url = await signedPdfUrl(top.file_path);
      setBest({...top, _pdfUrl: url});

      setRunning(false);
    } catch (e) {
      setError(e.message || "Failed to process job description")
      setRunning(false);
    }
  }


    
   return (
    <div className="jm-page">
      <header className="jm-header">
        <h1 className="jm-title">Match a Job to Your Best Resume</h1>
        <div className="jm-actions">
          <button className="jm-link" onClick={() => navigate("/dashboard")}>
            Back to Dashboard
          </button>
        </div>
      </header>
    <main className="jm-container">

      <form className="jm-form" onSubmit={onSubmit}>
        <label className="jm-label" htmlFor="jd">
          Paste Job Description
        </label>
        <textarea
          id="jd"
          className="jm-textarea"
          rows={12}
          placeholder="Paste the job description here…"
          value={jd}
          onChange={(e) => setJd(e.target.value)}
        />
        
        <button className="jm-submit" disabled={running}>
          {running ? "Matching…" : "Find Best Resume"}
        </button>
      </form>

      {error && <div className="jm-error">{error}</div>}

      {extracted && (
        <section className="jm-extracted">
          <h2>Extracted Focus Areas</h2>
          <div className="jm-extracted-grid">
            <article className="jm-card">
              <h3>Skills</h3>
              <pre className="jm-pre">{extracted.skills_text || "—"}</pre>
            </article>
            <article className="jm-card">
              <h3>Previous Experience</h3>
              <pre className="jm-pre">{extracted.past_experience_text || "—"}</pre>
            </article>
            <article className="jm-card">
              <h3>Education</h3>
              <pre className="jm-pre">{extracted.education_text || "—"}</pre>
            </article>
          </div>
        </section>
      )}

      {!!scored.length && (
        <section className="jm-scores">
          <h2>All Matches (Mean Cosine Similarity)</h2>
          <div className="jm-table-wrap">
            <table className="jm-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Score</th>
                  <th>Open</th>
                </tr>
              </thead>
              <tbody>
                {scored.map((r) => (
                  <tr key={r.id}>
                    <td>{r.title || "Resume"}</td>
                    <td>{r._score.toFixed(3)}</td>
                    <td>
                      <button
                        className="jm-row-btn"
                        onClick={async () => {
                          try {
                            const url = await signedPdfUrl(r.file_path);
                            setBest({ ...r, _pdfUrl: url });
                          } catch (e) {
                            setError(e?.message || "Failed to open resume.");
                          }
                        }}
                      >
                        Preview
                      </button>
                      <button
                        className="jm-row-btn jm-alt"
                        onClick={() => navigate(`/dashboard/${r.id}`)}
                      >
                        Open Full View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {best && (
        <section className="jm-best">
          <div className="jm-best-head">
            <h2>
              Best Match: <span className="jm-best-name">{best.title || "Resume"}</span>
            </h2>
            <div className="jm-best-cta">
              <button className="jm-row-btn jm-alt" onClick={() => navigate(`/dashboard/${best.id}`)}>
                Open in ViewResume
              </button>
              {best._pdfUrl && (
                <a className="jm-row-btn" href={best._pdfUrl} target="_blank" rel="noreferrer">
                  Download PDF
                </a>
              )}
            </div>
          </div>
          <div className="jm-viewer">
            {best._pdfUrl ? (
              <iframe className="jm-pdf" src={best._pdfUrl} title="Best Resume PDF" />
            ) : (
              <div className="jm-viewer-fallback">No preview available.</div>
            )}
          </div>
        </section>
      )}
    </main>
      
    </div>
  );
}

export default JobMatch;