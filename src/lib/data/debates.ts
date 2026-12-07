import type { Debate } from "../types";

const A = (id: string) => `https://www.zhihu.com/question/421697869/answer/${id}`;

/**
 * Questions where experienced exporters on Zhihu disagree. Every position links to a real post.
 * Counts are an AI reader's tally from 150-character answer summaries and have not been checked by a person.
 */
export const DEBATES: Debate[] = [
  {
    id: "sample_fee",
    reef: "sample_harvest",
    question: { en: "Should a buyer pay for samples?", zh: "该不该向客户收样品费？" },
    basis: { en: "48 answers under one Zhihu question, tallied from their summaries.", zh: "同一知乎问题下的48个回答，按摘要统计。" },
    url: "https://www.zhihu.com/question/421697869",
    positions: [
      { count: 24, stance: { en: "It depends on the sample's value and who is asking", zh: "看样品价值和客户情况" },
        argument: { en: "Cheap samples go free with the buyer paying freight; costly or custom samples are charged, usually refunded against the first order.", zh: "低值样品免费、客户付运费；高值或定制样品收费，通常在首单中返还。" },
        links: [{ label: "按产品类型区分", url: A("2593636176") }, { label: "样品价值与客户价值", url: A("78009646517") }] },
      { count: 16, stance: { en: "Charge, especially new buyers", zh: "要收，尤其是新客户" },
        argument: { en: "Payment filters out collectors, and people value what they paid for. One answer in full: 'Buyers I sent free samples to never ordered. Buyers who paid for samples all did.'", zh: "收费能筛掉骗样品的人，付过钱的东西才会被重视。有个回答只有一句：“发免费样品的客户最后都没有成单，收样品费的客户最后都成单了。”" },
        links: [{ label: "一句话回答", url: A("1533611889") }, { label: "样品费和运费一起收", url: A("2461737302") }] },
      { count: 4, stance: { en: "Free samples can be the right call", zh: "免费寄样也可以是对的" },
        argument: { en: "Where the sample costs little, or you are trying to break into a buyer who has plenty of suppliers. One seller sent free LED strips to a dozen buyers in her first year and one became a loyal customer.", zh: "样品本身不值钱，或者想打进不缺供应商的大客户时可以免费。有位卖家创业第一年给十几个客户免费寄LED灯条，其中一个成了忠实客户。" },
        links: [{ label: "化工样品全免", url: A("2527143743") }, { label: "LED灯条的例子", url: A("1993037265325299372") }] },
    ],
  },
  {
    id: "buyer_forwarder",
    reef: "release_without_payment",
    question: { en: "Is it acceptable for the buyer to name the freight forwarder?", zh: "能不能接受客户指定货代？" },
    basis: { en: "Positions taken in posts in the case base.", zh: "案例库帖子中的不同立场。" },
    positions: [
      { stance: { en: "Not with a new customer", zh: "新客户不能这么做" },
        argument: { en: "Collusion between the buyer and his forwarder is too easy. Get full payment before shipment, or check both parties and take a written guarantee against release without the bill.", zh: "货代与客户太容易勾结；要么出货前收齐余款，要么考察双方资质并让其出具不得无单放货的保函。" },
        links: [{ label: "索菲外贸笔记（137赞同）", url: "https://www.zhihu.com/question/404034685/answer/2004252014" }] },
      { stance: { en: "Acceptable, if responsibility is fixed in writing", zh: "可以接受，但必须书面锁定责任" },
        argument: { en: "Check the forwarder's licence first and sign an agreement that nothing is released without the seller's written instruction.", zh: "先核查货代资质，并签协议约定没有卖方书面指令不得放货。" },
        links: [{ label: "百运网国际快递", url: "https://zhuanlan.zhihu.com/p/2036146721475007115" }] },
      { stance: { en: "It is normal, and I hold the originals", zh: "这很正常，正本提单在我手上" },
        argument: { en: "This is what several sellers in the case base assumed before they lost the cargo. A forwarder's own bill may carry no title at all.", zh: "案例库里好几位卖家出事前都是这么想的；货代单可能根本不具备物权效力。" },
        links: [{ label: "Tess外贸Club 的求助案例", url: "https://zhuanlan.zhihu.com/p/656842531" }, { label: "巨鲨鱼资源（29赞同）", url: "https://zhuanlan.zhihu.com/p/498921548" }] },
    ],
  },
  {
    id: "accept_dp",
    reef: "abandon_squeeze",
    question: { en: "Should you accept D/P (documents against payment)?", zh: "D/P（付款交单）能不能接？" },
    basis: { en: "Positions taken in posts in the corpus.", zh: "语料帖子中的不同立场。" },
    positions: [
      { stance: { en: "Walk away", zh: "快跑" },
        argument: { en: "The bank only passes documents on and guarantees nothing. Once the cargo is at the port, whoever is nearer to it has the leverage.", zh: "银行只负责转交、不担保收款；货到了港口，货在谁手里谁才有主动权。" },
        links: [{ label: "海拓外贸学堂", url: "https://zhuanlan.zhihu.com/p/2037855077893918814" }] },
      { stance: { en: "Only with a proven customer and a loss you can absorb", zh: "只对验证过的老客户，且损失可承受" },
        argument: { en: "More than two years of clean payments, a shipment value you could lose, and a destination that does not release cargo without the bill.", zh: "合作两年以上且付款无瑕疵、货值不超过可承受的亏损、目的国没有无单放货惯例。" },
        links: [{ label: "经验分享", url: "https://zhuanlan.zhihu.com/p/2075329998202976151" }] },
      { stance: { en: "Safer than D/A, weaker than a letter of credit", zh: "比D/A安全，但不如信用证" },
        argument: { en: "It is a middle option: the buyer cannot take documents without paying, but nobody has promised to pay.", zh: "属于中间选项：买方不付款拿不到单，但没有任何人承诺付款。" },
        links: [{ label: "WA工具收藏大全", url: "https://zhuanlan.zhihu.com/p/2065397929075020972" }] },
    ],
  },
];

export const DEBATE_BY_REEF: Record<string, Debate | undefined> = Object.fromEntries(DEBATES.map((d) => [d.reef, d]));
