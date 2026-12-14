import { Link } from "react-router-dom";
import CustomerHeader from "../../home/ui/CustomerHeader";
import HomeFooterSection from "../../home/ui/HomeFooterSection";
import "./supportPage.css";

export type SupportPageKind = "about" | "contact" | "terms" | "privacy" | "advertise" | "copyright" | "faq" | "how-to" | "feedback";

type PageSection = { title: string; paragraphs?: string[]; items?: string[]; links?: { label: string; to: string }[] };
type SupportPageProps = { kind: SupportPageKind };

const pageContent: Record<SupportPageKind, {
  eyebrow: string;
  title: string;
  introduction: string;
  icon: string;
  sections: PageSection[];
}> = {
  about: {
    eyebrow: "About ChaoDesi",
    title: "Connect. Discover. Thrive.",
    introduction: "ChaoDesi is a community-focused platform that helps people find local businesses, services, classifieds, jobs, events, and useful opportunities in one place.",
    icon: "🤝",
    sections: [
      { title: "What we do", paragraphs: ["We bring local discovery tools together so residents can explore nearby providers and businesses, while organizations and professionals can present their services to the communities they serve."] },
      { title: "Our mission", paragraphs: ["Our mission is to make local discovery simpler, more relevant, and more accessible through verified information, location-aware search, and direct ways to connect."] },
      { title: "What you can discover", items: ["Yellow Pages business listings", "Local service providers", "Classified advertisements", "Jobs, events, community groups, and Chao TV", "Plans and promotional tools for businesses"] },
      { title: "Powered by Symplore Inc.", paragraphs: ["ChaoDesi is a product of Symplore Inc., building intelligent digital platforms that strengthen connections between people, businesses, and communities."] },
    ],
  },
  contact: {
    eyebrow: "Help & Support",
    title: "Contact ChaoDesi",
    introduction: "Contact our team for account assistance, listing questions, advertising enquiries, technical support, or general feedback.",
    icon: "🎧",
    sections: [
      { title: "Customer support", items: ["Email: info@chaodesi.com", "Phone: +1 248 430 4014", "Hours: Monday–Friday, 9:00 AM–5:00 PM Eastern Time"] },
      { title: "Office address", paragraphs: ["39555 Orchard Hill Place, Suite 203, Novi, MI 48375, United States."] },
      { title: "Before contacting us", items: ["Include your registered email address when asking about an account.", "Include the listing or posting reference number when available.", "Never send passwords, OTP codes, or payment credentials by email."] },
    ],
  },
  terms: {
    eyebrow: "Legal",
    title: "Terms & Conditions",
    introduction: "These terms govern access to and use of ChaoDesi. By creating an account, publishing content, or using the platform, you agree to use it responsibly and lawfully.",
    icon: "⚖",
    sections: [
      { title: "Account responsibilities", items: ["Provide accurate registration information and keep it current.", "Protect your login credentials and report suspected unauthorized access.", "Use your account only for lawful personal or business activity."] },
      { title: "Listings and user content", items: ["You must have the right to publish all submitted text, images, prices, and contact information.", "Content must not be misleading, unlawful, fraudulent, discriminatory, or infringe another party’s rights.", "ChaoDesi may review, reject, suspend, or remove content that violates platform rules."] },
      { title: "Transactions and third parties", paragraphs: ["ChaoDesi helps users discover and contact third-party businesses and providers. Unless expressly stated otherwise, agreements, payments, service delivery, warranties, and disputes remain between the customer and the third party."] },
      { title: "Platform availability", paragraphs: ["We work to keep ChaoDesi reliable and secure, but uninterrupted availability is not guaranteed. Features may be changed or suspended to improve the service or meet legal and security requirements."] },
      { title: "Contact", paragraphs: ["Questions about these terms can be sent to info@chaodesi.com."] },
    ],
  },
  privacy: {
    eyebrow: "Legal",
    title: "Privacy Policy",
    introduction: "This policy explains the types of information ChaoDesi uses to operate accounts, listings, location-aware discovery, communications, and platform security.",
    icon: "🛡",
    sections: [
      { title: "Information we collect", items: ["Account and profile details such as name, email address, and phone number", "Business, listing, classified, event, and service-posting information", "Location selections and approximate location when permission is granted", "Enquiries, reviews, support messages, and communication preferences", "Technical information used for security, diagnostics, and performance"] },
      { title: "How information is used", items: ["Provide and personalize ChaoDesi features", "Display relevant local results and public posting information", "Process enquiries and platform notifications", "Prevent abuse, investigate errors, and protect accounts", "Comply with applicable legal obligations"] },
      { title: "Sharing and visibility", paragraphs: ["Information intentionally added to a public listing may be visible to visitors. Service providers may help us host, maintain, secure, and communicate through the platform, but are not authorized to use information for unrelated purposes."] },
      { title: "Your choices", paragraphs: ["You may update profile and posting information through your account. For privacy questions or requests concerning your information, contact info@chaodesi.com."] },
      { title: "Security and retention", paragraphs: ["We use reasonable technical and organizational safeguards. Information is retained only as needed for platform operations, security, dispute handling, and legal requirements."] },
    ],
  },
  advertise: {
    eyebrow: "Grow with ChaoDesi",
    title: "Advertise With Us",
    introduction: "Reach people who are actively looking for businesses, services, events, products, and opportunities in their local area.",
    icon: "📣",
    sections: [
      { title: "Ways to promote", items: ["Create and enhance a Yellow Pages business listing", "Publish a local service provider profile", "Post classified advertisements, jobs, events, products, or offers", "Use available featured placement and subscription options"] },
      { title: "Why advertise on ChaoDesi", items: ["Location-aware discovery", "Category-specific visibility", "Direct customer enquiries", "A dashboard for managing postings and activity"] },
      { title: "Start advertising", paragraphs: ["Create an account and choose the posting type that fits your goal. For campaign or partnership questions, contact info@chaodesi.com."] },
    ],
  },
  faq: {
    eyebrow: "Help & Support",
    title: "Frequently Asked Questions",
    introduction: "Quick answers about posting on ChaoDesi, plans and payments, and getting help.",
    icon: "?",
    sections: [
      { title: "How do I create a new listing?", paragraphs: ["Sign in and open Post Your Ads. Choose a Business Listing (Yellow Pages) for a business profile, or an Ad Post (Classifieds) for something you want to sell, rent or announce. Pick the category, subcategory and detailed category, fill in the details and submit."], links: [{ label: "Start a listing", to: "/dashboard/listings/start" }] },
      { title: "When does my listing go live?", paragraphs: ["New listings start as “Waiting for approval”. Our team reviews them, and you can follow the status of every posting from your dashboard."], links: [{ label: "My listings", to: "/dashboard/all-listing" }] },
      { title: "How do I offer my services as a provider?", paragraphs: ["Create a service provider profile, choose every service you provide and the areas you cover. Customers can then find you under Service Experts and send you enquiries."], links: [{ label: "List your service", to: "/dashboard/services/new" }] },
      { title: "How do I change a free listing to a premium plan?", paragraphs: ["Open Pricing Plans (Dashboard → Payment & plan → Change My Plan) and choose the plan you want. Paid plans add more postings and better placement."], links: [{ label: "Change plan", to: "/pricing-details" }, { label: "Compare plans", to: "/pricing-details" }] },
      { title: "How do I make a payment?", paragraphs: ["When you choose a paid plan, posting package or event ticket, ChaoDesi opens a secure Razorpay checkout. After payment you can find your receipts under Invoices in the dashboard."], links: [{ label: "Invoices", to: "/dashboard/invoice" }] },
      { title: "What is a user type, and can I change mine?", paragraphs: ["Your user type (Customer or Service Provider) decides which tools you see after signing in. To change it, contact our support team with your registered email address."] },
      { title: "How do I contact the support team?", paragraphs: ["Email info@chaodesi.com or call +1 248 430 4014, Monday–Friday, 9:00 AM–5:00 PM Eastern Time."], links: [{ label: "Contact us", to: "/contact-us" }] },
    ],
  },
  "how-to": {
    eyebrow: "Guides",
    title: "How To Use ChaoDesi",
    introduction: "Step-by-step guides for the most common tasks.",
    icon: "✓",
    sections: [
      { title: "Post a business listing (Yellow Pages)", items: ["Sign in and open Post Your Ads.", "Choose “Business Listing (Yellow Pages)”.", "Select the category, subcategory and detailed category that fit your business.", "Add your contact details, location, photos and opening hours.", "Submit. The listing appears once it is approved."], links: [{ label: "Start now", to: "/dashboard/listings/start" }] },
      { title: "Post a classified ad", items: ["Sign in and open Post Your Ads.", "Choose “Ad Post (Classifieds)”.", "Pick a category, then fill in the item details and price.", "Upload clear photos and submit."], links: [{ label: "Post an ad", to: "/dashboard/classifieds/step-1" }] },
      { title: "Offer your services", items: ["Open List your service.", "Choose your service category and tick every service you provide.", "Add the business locations you serve and your contact details.", "Choose a plan and publish your provider profile."], links: [{ label: "List your service", to: "/dashboard/services/new" }] },
      { title: "Find a local provider", items: ["Open Service Experts.", "Search for a service, or filter by category and city.", "Open a provider’s details to see their services and contact them."], links: [{ label: "Service Experts", to: "/service-experts/index" }] },
      { title: "Manage your postings", items: ["Open your dashboard.", "Use All Listings, Ad Posts or Service Bookings to edit, pause or remove a posting.", "Check Notifications for approvals and enquiries."], links: [{ label: "Go to dashboard", to: "/dashboard" }] },
    ],
  },
  feedback: {
    eyebrow: "Help & Support",
    title: "Share Your Feedback",
    introduction: "Tell us what works well and what we should improve. Every message is read by the ChaoDesi team.",
    icon: "✎",
    sections: [
      { title: "What helps us most", items: ["The page or feature you were using", "What you expected to happen, and what happened instead", "Screenshots, if something looked wrong", "Your registered email address, if it concerns your account"] },
      { title: "How to send feedback", paragraphs: ["Email your feedback to info@chaodesi.com with the subject “Feedback”. For urgent account or payment problems, call +1 248 430 4014 during support hours."] },
      { title: "Please don’t include", paragraphs: ["Never send passwords, OTP codes or card details, and don’t share personal information about other people."] },
    ],
  },
  copyright: {
    eyebrow: "Legal",
    title: "Copyright Policy",
    introduction: "ChaoDesi respects intellectual-property rights and expects users to publish only content they own or are authorized to use.",
    icon: "©",
    sections: [
      { title: "Protected content", paragraphs: ["The ChaoDesi name, branding, interface, original text, graphics, software, and platform materials are protected by applicable intellectual-property laws unless otherwise identified."] },
      { title: "User-submitted content", items: ["Do not upload copied photographs, logos, descriptions, videos, or documents without permission.", "The person publishing content is responsible for confirming usage rights.", "Content may be removed when a credible infringement concern is received."] },
      { title: "Report an infringement", items: ["Identify the protected work and the ChaoDesi page containing the disputed material.", "Provide your name, contact details, and a statement explaining your rights.", "Email info@chaodesi.com with the subject “Copyright Notice.”"] },
      { title: "Good-faith review", paragraphs: ["We may request additional information, restrict access to disputed material during review, and notify the user who submitted it."] },
    ],
  },
};

export default function SupportPage({ kind }: SupportPageProps) {
  const content = pageContent[kind];

  return (
    <>
      <CustomerHeader />
      <main className="support-page">
        <section className="support-page__hero">
          <div className="support-page__container">
            <div className="support-page__hero-icon" aria-hidden="true"><span>{content.icon}</span></div>
            <div><span>{content.eyebrow}</span><h1>{content.title}</h1><p>{content.introduction}</p></div>
          </div>
        </section>
        <div className="support-page__container support-page__body">
          <article className="support-page__content">
            {content.sections.map((section) => (
              <section key={section.title}>
                <h2>{section.title}</h2>
                {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                {section.items?.length ? <ul>{section.items.map((item) => <li key={item}>{renderContactItem(item)}</li>)}</ul> : null}
                {section.links?.length ? (
                  <p className="support-page__links">
                    {section.links.map((link) => <Link key={link.to} to={link.to}>{link.label}</Link>)}
                  </p>
                ) : null}
              </section>
            ))}
          </article>
          <aside className="support-page__aside">
            <i className="material-icons">contact_support</i>
            <h2>Need more help?</h2>
            <p>Our support team can help with accounts, postings, advertising, and policy questions.</p>
            <a href="mailto:info@chaodesi.com">Email support</a>
            <a className="is-secondary" href="tel:+12484304014">+1 248 430 4014</a>
          </aside>
        </div>
        {kind === "feedback" ? (
          <section className="support-page__cta">
            <h2>Ready to share your thoughts?</h2>
            <p>Your email app opens with the subject filled in.</p>
            <a href="mailto:info@chaodesi.com?subject=Feedback">Send feedback</a>
          </section>
        ) : null}
        {kind === "advertise" ? (
          <section className="support-page__cta">
            <h2>Ready to reach your community?</h2>
            <p>Create your ChaoDesi posting and manage it from one dashboard.</p>
            <Link to="/post-your-ads">Start advertising</Link>
          </section>
        ) : null}
      </main>
      <HomeFooterSection />
    </>
  );
}

function renderContactItem(item: string) {
  if (item.startsWith("Email: ")) return <><strong>Email:</strong> <a href="mailto:info@chaodesi.com">info@chaodesi.com</a></>;
  if (item.startsWith("Phone: ")) return <><strong>Phone:</strong> <a href="tel:+12484304014">+1 248 430 4014</a></>;
  return item;
}
