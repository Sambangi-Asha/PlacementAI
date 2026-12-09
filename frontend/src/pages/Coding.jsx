
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import api from "../services/api";
import { cleanHtml, errorMessage } from "../utils/helpers";

const LANGUAGES = ["Python", "Java", "C", "C++"];
const DIFFICULTIES = ["Easy", "Medium", "Hard"];

function Coding() {
  const navigate = useNavigate();

  const [language, setLanguage] = useState("Python");
  const [difficulty, setDifficulty] = useState("Easy");

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const busyRef = useRef(false);

  // ==========================================
  // CLEAR PREVIOUS RESULTS
  // ==========================================

  const clearResults = () => {
    setQuestions([]);
    setError("");
  };

  // ==========================================
  // GENERATE CODING QUESTIONS
  // ==========================================

  const generateQuestions = async (event) => {
    event.preventDefault();

    if (busyRef.current) {
      return;
    }

    clearResults();

    if (
      !LANGUAGES.includes(language) ||
      !DIFFICULTIES.includes(difficulty)
    ) {
      setError(
        "Please select a valid language and difficulty."
      );

      return;
    }

    busyRef.current = true;
    setLoading(true);

    try {
      const response = await api.post(
        "/coding/questions",
        {
          language,
          difficulty,
        }
      );

      const content = response.data?.questions;

      if (
        typeof content !== "string" ||
        !content.trim()
      ) {
        setError(
          "The AI service returned an invalid response."
        );

        return;
      }

      // ==========================================
      // EXTRACT COMPLETE CODING QUESTIONS
      // ==========================================
      // The backend separates questions using <hr>.
      // Only retain sections containing question
      // headings. Ignore the final AI disclaimer.

      const headingPattern =
        /<h3>\s*Question\s+\d+\s*<\/h3>/i;

      const questionList = cleanHtml(content)
        .split(/<hr\s*\/?>/i)
        .map((question) => question.trim())
        .filter((question) =>
          headingPattern.test(question)
        )
        .map((question) =>
          question.slice(
            question.search(headingPattern)
          )
        );

      // Verify exactly five numbered questions.

      if (questionList.length !== 5) {
        setError(
          "The AI service did not return five complete questions. Please try again."
        );

        return;
      }

      const questionNumbers = questionList.map(
        (question) => {
          const match = question.match(
            /<h3>\s*Question\s+(\d+)\s*<\/h3>/i
          );

          return match ? Number(match[1]) : null;
        }
      );

      const validQuestionNumbers =
        questionNumbers.every(
          (number, index) => number === index + 1
        );

      if (!validQuestionNumbers) {
        setError(
          "The generated question numbering is invalid. Please try again."
        );

        return;
      }

      setQuestions(questionList);

    } catch (err) {
      setError(errorMessage(err));

    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  };

  // ==========================================
  // RESET PAGE
  // ==========================================

  const resetPage = () => {
    if (busyRef.current) {
      return;
    }

    setLanguage("Python");
    setDifficulty("Easy");

    clearResults();
  };

  // ==========================================
  // OPEN CODING WORKSPACE
  // ==========================================

  const attemptQuestion = (question, index) => {
    navigate("/coding-workspace", {
      state: {
        question,
        language,
        difficulty,
        questionNumber: index + 1,
      },
    });
  };

  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (
    <div className="container mt-5 mb-5">

      <div className="card shadow-lg p-3 p-md-4">

        <h2 className="text-center mb-2">
          💻 AI Coding Interview Agent
        </h2>

        <p className="text-center text-muted mb-4">
          Generate coding problems and practice in an
          interactive coding workspace.
        </p>

        <form onSubmit={generateQuestions}>

          <fieldset disabled={loading}>

            <div className="row">

              {/* Programming Language */}

              <div className="col-md-6 mb-3">

                <label
                  className="form-label"
                  htmlFor="coding-language"
                >
                  Programming Language
                </label>

                <select
                  id="coding-language"
                  className="form-select"
                  value={language}
                  onChange={(event) => {
                    setLanguage(event.target.value);
                    clearResults();
                  }}
                >

                  {LANGUAGES.map((item) => (
                    <option
                      key={item}
                      value={item}
                    >
                      {item}
                    </option>
                  ))}

                </select>

              </div>

              {/* Difficulty */}

              <div className="col-md-6 mb-3">

                <label
                  className="form-label"
                  htmlFor="coding-difficulty"
                >
                  Difficulty
                </label>

                <select
                  id="coding-difficulty"
                  className="form-select"
                  value={difficulty}
                  onChange={(event) => {
                    setDifficulty(event.target.value);
                    clearResults();
                  }}
                >

                  {DIFFICULTIES.map((item) => (
                    <option
                      key={item}
                      value={item}
                    >
                      {item}
                    </option>
                  ))}

                </select>

              </div>

            </div>

            {/* Action Buttons */}

            <div className="d-flex flex-wrap gap-2">

              <button
                type="submit"
                className="btn btn-success flex-grow-1"
                disabled={loading}
              >

                {loading ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      aria-hidden="true"
                    />

                    Generating Questions...
                  </>
                ) : (
                  "Generate Questions"
                )}

              </button>

              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={resetPage}
                disabled={loading}
              >
                Reset
              </button>

            </div>

          </fieldset>

        </form>

        {/* Loading Message */}

        {loading && (
          <div
            className="alert alert-info mt-4"
            role="status"
          >
            Generating five coding questions.
            Please wait...
          </div>
        )}

        {/* Error Message */}

        {error && (
          <div
            className="alert alert-danger mt-4"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* Generated Questions */}

        {questions.length > 0 && (

          <section className="mt-5">

            <h3 className="mb-3">
              Generated Questions
            </h3>

            <div className="alert alert-secondary">

              <strong>Language:</strong> {language}

              {" | "}

              <strong>Difficulty:</strong> {difficulty}

              {" | "}

              <strong>Total:</strong> {questions.length}

            </div>

            <p className="small text-muted">
              AI-generated problems and examples may
              contain errors. Verify important details
              before use.
            </p>

            {questions.map((question, index) => (

              <div
                key={index}
                className="card shadow-sm mb-4"
              >

                <div className="card-body">

                  {/* Complete Sanitized Question */}

                  <div
                    className="ai-output"
                    dangerouslySetInnerHTML={{
                      __html: cleanHtml(question),
                    }}
                  />

                  {/* Open Coding Workspace */}

                  <button
                    type="button"
                    className="btn btn-primary mt-3"
                    onClick={() =>
                      attemptQuestion(question, index)
                    }
                  >
                    Attempt Question {index + 1}
                  </button>

                </div>

              </div>

            ))}

          </section>

        )}

      </div>

    </div>
  );
}

export default Coding;