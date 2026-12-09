
import AgentPage from "../components/AgentPage";

function Interview() {
  return (
    <AgentPage
      title="🎤 Interview Agent"
      endpoint="/interview/questions"
      resultKey="questions"
      buttonText="Generate Interview Questions"
      buttonClass="btn-warning"
      fields={[
        {
          name: "role",
          label: "Role",
          placeholder: "AI/ML Engineer",
          maxLength: 150,
        },
        {
          name: "experience",
          label: "Experience",
          placeholder: "Fresher / 1 year",
          maxLength: 100,
        },
        {
          name: "skills",
          label: "Skills",
          placeholder: "Python, SQL, Machine Learning",
          type: "textarea",
          rows: 3,
          required: false,
          maxLength: 1500,
          help: "Enter your current skills for more relevant questions.",
        },
      ]}
    />
  );
}

export default Interview;
