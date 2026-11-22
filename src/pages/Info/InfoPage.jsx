const copy = {
  privacy: [
    "HungerPoint uses account, address, order, and contact details to provide and support food ordering services.",
    "We do not sell personal information. Payment details are handled only by the configured payment provider.",
    "For privacy requests or account deletion, contact contact@abc.com.",
  ],
  terms: [
    "By placing an order, you confirm that the supplied delivery information is accurate.",
    "Orders remain subject to stock availability and restaurant confirmation. A cancelled or unavailable order may be refunded.",
    "For support, refunds, or cancellations, use the Contact Us page.",
  ],
};

const InfoPage = ({ title, kind }) => (
  <main style={{ minHeight: "60vh", maxWidth: "760px", margin: "48px auto", padding: "0 20px" }}>
    <h1>{title}</h1>
    {(copy[kind] || copy.terms).map((paragraph) => (
      <p key={paragraph} style={{ lineHeight: 1.7 }}>{paragraph}</p>
    ))}
  </main>
);

export default InfoPage;
