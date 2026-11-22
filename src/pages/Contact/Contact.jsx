import { useContext, useState } from "react";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import "./contact.css";

const Contact = () => {
  const { url } = useContext(StoreContext);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "General enquiry",
    message: "",
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const response = await fetch(`${url}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to send your message. Please try again.",
        );
      }

      toast.success(data.message);
      setForm({
        name: "",
        email: "",
        phone: "",
        subject: "General enquiry",
        message: "",
      });
    } catch (error) {
      toast.error(
        error.message || "Unable to send your message. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="contact-page">
      <section className="contact-heading">
        <p>Support that cares</p>
        <h1>Let&apos;s talk</h1>
        <span>
          Have a question about an order, partnership, or our menu? Our team is
          ready to help.
        </span>
      </section>

      <section className="contact-layout">
        <aside className="contact-details">
          <div>
            <span className="contact-detail-icon" aria-hidden="true">
              &#9993;
            </span>
            <div>
              <small>Email us</small>
              <a href="mailto:contact@abc.com">contact@abc.com</a>
            </div>
          </div>
          <div>
            <span className="contact-detail-icon" aria-hidden="true">
              &#9742;
            </span>
            <div>
              <small>Call us</small>
              <a href="tel:+919998886666">+91 999 888 6666</a>
            </div>
          </div>
          <div>
            <span className="contact-detail-icon" aria-hidden="true">
              &#8982;
            </span>
            <div>
              <small>Working hours</small>
              <p>Monday–Sunday, 9:00 AM–11:00 PM</p>
            </div>
          </div>

          <div className="contact-hours">
            <span>Average response time</span>
            <strong>Within 2 hours</strong>
          </div>
        </aside>

        <form className="contact-form" onSubmit={handleSubmit}>
          <div className="contact-form-heading">
            <p>Send a message</p>
            <h2>How can we help?</h2>
          </div>

          <div className="contact-form-grid">
            <label>
              Full name
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Your full name"
                maxLength="100"
                required
              />
            </label>
            <label>
              Email address
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                maxLength="254"
                required
              />
            </label>
            <label>
              Phone number
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 00000 00000"
                maxLength="30"
              />
            </label>
            <label>
              Subject
              <select
                name="subject"
                value={form.subject}
                onChange={handleChange}
              >
                <option>General enquiry</option>
                <option>Order support</option>
                <option>Refund or cancellation</option>
                <option>Restaurant partnership</option>
                <option>Feedback</option>
              </select>
            </label>
          </div>

          <label className="contact-message">
            Message
            <textarea
              name="message"
              value={form.message}
              onChange={handleChange}
              placeholder="Tell us how we can help..."
              rows="6"
              minLength="10"
              maxLength="5000"
              required
            />
          </label>

          <button
            type="submit"
            className="contact-submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Sending..." : "Send message"}
            <span aria-hidden="true">&rarr;</span>
          </button>
        </form>
      </section>
    </main>
  );
};

export default Contact;
