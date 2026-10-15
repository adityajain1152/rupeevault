export interface SampleEmailTemplate {
  id: string;
  sender: string;
  subject: string;
  preview: string;
  body: string;
  type: 'card_spend' | 'gift_card' | 'statement';
}

export const SAMPLE_INDIAN_EMAILS: SampleEmailTemplate[] = [
  {
    id: 'email-1',
    sender: 'alerts@hdfcbank.net',
    subject: 'Alert: Update on your HDFC Bank Credit Card',
    preview: 'Transaction of INR 2,499.00 at AMAZON INDIA',
    type: 'card_spend',
    body: `Dear Aditya,

Alert: Update on your HDFC Bank Credit Card ending 4092 for INR 2,499.00 spent at AMAZON INDIA on 14-OCT-26 14:22:10.

Avail limit: INR 4,82,501.00.
Total Credit Limit: INR 8,00,000.00.

Reward Points accrued will reflect in your next monthly statement. If this was not done by you, please call 1800 258 3838 immediately.

Warm Regards,
HDFC Bank Cards Team`
  },
  {
    id: 'email-2',
    sender: 'orders@gyftr.com',
    subject: 'Gyftr: Your Flipkart E-Gift Card voucher is ready!',
    preview: 'Voucher code for Flipkart Rs. 1,000 generated',
    type: 'gift_card',
    body: `Hello Aditya,

Congratulations! Your SmartBuy Gyftr order #GYF-9823194 has been processed successfully.

Brand: Flipkart E-Gift Card
Voucher Code: FKGC9482019482
Card PIN: 3948
Value: Rs. 1000.00
Expiry: 30-Nov-2027

To redeem, visit flipkart.com or Flipkart app -> My Account -> Gift Cards -> Add a Gift Card.

Accelerated Rewards: 5X Reward Points earned on your HDFC Infinia Credit Card!

Regards,
Team Gyftr`
  },
  {
    id: 'email-3',
    sender: 'credit_cards@icicibank.com',
    subject: 'Transaction Alert: ICICI Bank Credit Card XX8004',
    preview: 'INR 1,250.00 spent at SWIGGY',
    type: 'card_spend',
    body: `Dear Aditya,

INR 1,250.00 was spent on your ICICI Bank Credit Card XX8004 on 14-Oct-26 at SWIGGY. 
Available Credit Limit: INR 2,98,750.00.

Cashback Earned: Flat 5% (INR 62.50) will be directly credited to your Amazon Pay balance or statement.

Thank you for banking with ICICI Bank.`
  },
  {
    id: 'email-4',
    sender: 'donotreply@woohoo.in',
    subject: 'Woohoo Delivery: Amazon Pay E-Gift Card Order #WH-448102',
    preview: 'Amazon Pay Gift Card Rs. 2,500 delivered',
    type: 'gift_card',
    body: `Dear Aditya,

Here is your Amazon Pay E-Gift Card purchased via Woohoo!

Card No: 6014 8521 9904 1123
PIN: 8492
worth INR 2,500.00
Valid till 14-Oct-2027

Claim Link: amazon.in/addgiftcard
Add the 16-digit code and claim directly to your Amazon Pay wallet.

Thank you for using Woohoo.in!`
  },
  {
    id: 'email-5',
    sender: 'alerts@axisbank.com',
    subject: 'Axis Bank Credit Card Transaction Alert',
    preview: 'INR 4,999.00 spent at CROMA',
    type: 'card_spend',
    body: `Dear Aditya,

Transaction Alert: Axis Bank Credit Card no. XX1923 has been debited for INR 4,999.00 on 14-Oct-26 at CROMA. 
Avail Lmt: INR 3,45,000.00.

Miles Earned: 200 Axis EDGE Miles added to your Axis Atlas tier milestone.

Axis Bank Ltd.`
  },
  {
    id: 'email-6',
    sender: 'noreply@myntra.com',
    subject: 'Your Myntra E-Gift Card is here!',
    preview: 'Myntra Gift Voucher code MYN8839219',
    type: 'gift_card',
    body: `Hi Aditya,

Your Myntra E-Gift Card has been delivered.

Gift Code: MYN8839219
PIN: 9281
Value: Rs. 1500.00
Expiry: 15-Oct-2027

Apply this gift card code at checkout or save it in your Myntra M-Wallet.

Happy Shopping!
Myntra Fashion`
  },
  {
    id: 'email-7',
    sender: 'alerts@americanexpress.com',
    subject: 'American Express: Transaction of INR 8,990.00',
    preview: 'Purchase of INR 8,990.00 at APPLE STORE INDIA',
    type: 'card_spend',
    body: `Dear Aditya,

Alert: You made a purchase of INR 8,990.00 on your American Express Card ending in 1004 at APPLE STORE INDIA on October 14, 2026.

Milestone update: You have crossed INR 2,80,000 in spend towards your Platinum Travel Annual Milestone 1 (Target: INR 4,00,000 for 40,000 Bonus Points).

American Express Banking Corp.`
  },
  {
    id: 'email-8',
    sender: 'vouchers@swiggy.in',
    subject: 'Swiggy Money Voucher Activated',
    preview: 'Rs. 500 Swiggy Money Voucher SWIGGY500OCT',
    type: 'gift_card',
    body: `Hey Foodie!

Your Swiggy Money Voucher code SWIGGY500OCT has been activated with balance Rs. 500.00.
Card PIN: 7721
Valid till 31-Dec-2026.

Open Swiggy App -> Swiggy Money -> Add Voucher to redeem immediately.

Swiggy India`
  },
  {
    id: 'email-9',
    sender: 'estatement@hdfcbank.net',
    subject: 'HDFC Bank Credit Card e-Statement for Card ending 4092',
    preview: 'Total Amount Due: INR 42,850.00. Payment Due Date: 05-NOV-26',
    type: 'statement',
    body: `Dear Aditya,

Your HDFC Bank Credit Card statement for card ending 4092 has been generated for the billing period ending 15-OCT-26.

Total Amount Due: INR 42,850.00
Minimum Amount Due: INR 2,150.00
Payment Due Date: 05-NOV-26

Please ensure timely payment to avoid late payment charges and maintain a healthy credit score.

Warm Regards,
HDFC Bank`
  }
];
