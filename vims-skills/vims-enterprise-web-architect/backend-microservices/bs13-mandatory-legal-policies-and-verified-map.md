# BS-13: Mandatory Legal Policies Modal (`Privacy`, `Terms`, `Refund & Delivery`) & Verified Map Embed

## Purpose
Ensures 100% of generated business websites include complete, clickable, business-personalized legal compliance policies required for payment gateways (Razorpay), ad platforms (Google/Meta Ads), and customer trust — alongside a clean, high-visibility embedded Google Map pinned to the business's verified full address.

---

## Core Architecture Rules
1. **Interactive Legal Policy Suite in Footer (`#legal-policy-modal`)**:
   - Every generated website footer MUST render three clickable policy links:
     - **Privacy Policy** (Data collection, order/enquiry usage, cookie safety, Razorpay PCI-DSS encryption, and region-specific statutory rights under **India DPDP Act 2023**, **UAE PDPL**, **US CCPA**, or **Australian Privacy Act 1988**).
     - **Terms & Conditions** (Official pricing, order/appointment confirmation, product authenticity, intellectual property of brand assets, and jurisdiction).
     - **Refund, Cancellation & Delivery Policy** (Order cancellation window, damaged/perishable replacement or appointment rescheduling, dispatch timelines, and verified refund processing back to original UPI/Card payment method within 5–7 business days).
   - Each policy is dynamically populated with the business's real `businessName`, `fullAddress`, `phone`, `email`, and category — never placeholder `[Company Name]` text.
   - Pressing `Escape` or clicking the backdrop closes `#legal-policy-modal`, `#item-modal`, `#rzp-pay-modal`, and `#cart-drawer`.
2. **Verified High-Clarity Google Maps Embed**:
   - Build the embedded map query from `${businessName}, ${fullAddress || city}` on a bright neutral map container (`bg-slate-100`) with zero dark filters, eager visibility in the Contact section, and a direct **Open in Google Maps ↗** fallback button.
