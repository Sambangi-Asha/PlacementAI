
import AgentPage from "../components/AgentPage";

function Aptitude() {
  return (
    <AgentPage
      title="🧠 Aptitude Agent"
      endpoint="/aptitude/questions"
      resultKey="questions"
      buttonText="Generate Questions"
      buttonClass="btn-danger"
      fields={[
        {
          name: "topic",
          label: "Topic",
          placeholder: "Percentages, Time & Work...",
          maxLength: 200,
        },
        {
          name: "difficulty",
          label: "Difficulty",
          options: [
            "Easy",
            "Medium",
            "Hard",
          ],
        },
      ]}
    />
  );
}

export default Aptitude;
