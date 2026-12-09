
import AgentPage from "../components/AgentPage";

function Company() {
  return (
    <AgentPage
      title="🏢 Company Preparation"
      endpoint="/company/prepare"
      resultKey="preparation"
      buttonText="Get Preparation Guide"
      buttonClass="btn-dark"
      fields={[
        {
          name: "company",
          label: "Company Name",
          placeholder: "Amazon, HCLTech, Microsoft",
          maxLength: 150,
        },
        {
          name: "role",
          label: "Role",
          placeholder: "Software Engineer",
          maxLength: 150,
        },
      ]}
    />
  );
}

export default Company;
