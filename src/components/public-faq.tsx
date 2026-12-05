import {Plus} from "lucide-react";

const guestApp = ["Do guests need to install an app?", "Guests open the menu in their phone’s browser by scanning their table’s QR code. Ordering follows the rules you set for your restaurant."] as const;
const combinedBill = ["Can a table place a second order on the same bill?", "Yes. Orders from the same dining visit can be combined into a single table bill."] as const;
const applicationCost = ["Do I have to pay to apply?", "Applying is free. Your chosen plan is a preference for the application."] as const;

export const homepageQuestions = [guestApp, combinedBill, applicationCost];

export const publicFAQ = [
  {title: "Using Orvilo", questions: [
    guestApp,
    ["How does the kitchen receive orders?", "New orders appear as tickets on the kitchen display. Staff can update the order status as it moves through preparation and service."],
    combinedBill,
    ["How are guest payments recorded?", "Staff record payments after confirming they’ve received them. Automatic online payment confirmation is currently unavailable."],
    ["Can guests use coupons?", "Guests can view available offers or request a coupon. The backend checks eligibility and the final discount at checkout. Limits based on guest-entered phone numbers are not proof of a verified identity."],
    ["Can staff have different permissions?", "Yes. Staff access can be restricted by role, branch, and the approved plan."],
  ]},
  {title: "Early access and plans", questions: [
    ["Can my restaurant start immediately?", "Applications are reviewed in batches based on available capacity. Selected restaurants receive an invitation to register."],
    applicationCost,
    ["Which features are included in my plan?", "Current prices and plan descriptions appear on the pricing page. Included features and branch access are confirmed during onboarding."],
    ["Can I use Orvilo at multiple branches?", "Tell us how many branches you operate when you apply. Onboarding starts with one branch. Additional access depends on your approved arrangement."],
    ["What should I do if my invitation expires?", "Request a replacement through the same channel where you received the invitation."],
  ]},
] as const;

export function PublicQuestions({questions}: {questions: readonly (readonly [string, string])[]}) {
  return (
    <div className="marketing-questions">
      {questions.map(([question, answer]) => (
        <details key={question}>
          <summary>{question}<Plus size={18} aria-hidden="true" /></summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
}
