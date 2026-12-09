
import AgentPage from "../components/AgentPage";

function Learning() {
  return (
    <AgentPage
      title="📚 Learning Agent"
      endpoint="/learning/roadmap"
      resultKey="roadmap"
      buttonText="Generate Learning Plan"
      buttonClass="btn-info"
      fields={[
        {
          name: "skill",
          label: "Skill",
          placeholder: "Python, DSA, Machine Learning...",
          maxLength: 300,
        },
        {
          name: "level",
          label: "Current Level",
          options: [
            "Beginner",
            "Intermediate",
            "Advanced",
          ],
        },
        {
          name: "days",
          label: "Preparation Duration (Days)",
          type: "number",
          defaultValue: 30,
          min: 1,
          max: 365,
          help: "Choose a preparation period from 1 to 365 days.",
        },
      ]}
    />
  );
}

export default Learning;
