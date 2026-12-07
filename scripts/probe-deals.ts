// Hand-written probe deals (not test items) for checking the rules reader on the kind of text a visitor might paste.
// Run: npx tsx scripts/probe-deals.ts
import { extractDeal } from "../src/lib/extract/rules";
import { analyse } from "../src/lib/match";
import { CASES } from "../src/lib/data";
const deals: Record<string, string> = {
  nigeria_samples: `Hello, I am John from Lagos, Nigeria. We are a big importer of solar panels for government projects. Please send 5 free samples by DHL so we can test. We will order 3 containers after test. Kindly also note we need you to pay the registration fee for the import license of 300 USD which we will deduct from first order.`,
  zh_thirdparty: `客户是俄罗斯的，订单20万美金，说因为制裁，美元付不了，要让他在义乌的朋友用人民币转到我们老板个人卡上，货发到哈萨克斯坦阿拉木图，再转运。定金30%，余款见提单复印件付。`,
  lc_soft: `Buyer from Bangladesh opened an irrevocable L/C at 90 days sight for USD 85,000, garments. Documents required include an inspection certificate signed by the applicant's representative. Latest shipment date is in 12 days. Partial shipment not allowed.`,
  fake_swift: `Customer in Turkey says he has paid the full balance of USD 46,000 and sent us a SWIFT copy (MT103) as a PDF, asks us to release the original B/L today because the ship is arriving tomorrow. Our bank has not received the money yet.`,
  safe: `German customer, 5th repeat order of LED lamps, 100% T/T in advance received into our company account from their company account. CIF Hamburg. Contract signed, SGS inspection agreed, we hold insurance with Sinosure.`,
  zh_oa: `美国客户，第二次合作，说他们公司规定只能OA 90天付款，第一单是30%定金70%见提单副本，付款都正常。这次订单金额50万美金，比上次大5倍，要求尽快出货。`,
  undervalue: `Buyer in the US asks us to write USD 8,000 on the commercial invoice instead of the real USD 32,000 to save on customs duty, and to declare the goods as "plastic parts". Shipment by DDP to Los Angeles.`,
  zh_undervalue: `美国客户要求我们发票上低报货值，只写实际金额的三分之一，品名写成配件，说这样清关快、关税少。我们走DDP。`,
  logo: `Customer from Saudi Arabia wants 2,000 pairs of sneakers with the Nike logo, says they have authorization but cannot show it. 50% deposit, balance before shipment.`,
  zh_da: `印度客户要求付款方式改成D/A 90天，说他们银行规定的。货值12万美金，第一次合作，海运到孟买。`,
  bank_change: `Email from our buyer's accountant: "Please note our company bank account has changed due to an audit, kindly send the refund of USD 3,000 to the new account in Hong Kong." The email address is slightly different from usual.`,
  zh_abandon: `巴西客户，货已经到港两周了，一直不来提货，说市场不好，要我们降价30%才付尾款，否则就弃货。目的港滞港费每天在涨。`,
  zh_sample_fee: `非洲客户说要来工厂考察，让我们先付他的签证邀请费和酒店费用2000美金，说下单后从货款里扣。还要求寄免费样品。`,
};
for (const [k, t] of Object.entries(deals)) {
  const d = extractDeal(t); const a = analyse(d, CASES);
  console.log(`\n== ${k}: stage=${d.stage} market=${d.market} payment=${d.payment}`);
  console.log("  signals:", d.signals.map((s) => s.id).join(", "));
  console.log("  reefs:", a.reefs.map((r) => `${r.reef}(${r.level},${Math.round(r.evidence*100)},${r.matches.length}p)`).join("; ") || "none");
}
