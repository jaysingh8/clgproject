import providerReviewModel from "../models/providerReview.js";

export const getProviderReviewSummaries = async (providerIds) => {
    if (!providerIds.length) return new Map();

    const summaries = await providerReviewModel.aggregate([
        { $match: { provider: { $in: providerIds } } },
        {
            $group: {
                _id: "$provider",
                average: { $avg: "$rating" },
                count: { $sum: 1 },
            },
        },
    ]);

    return new Map(summaries.map((summary) => [
        summary._id.toString(),
        {
            ratingAverage: Math.round(summary.average * 10) / 10,
            ratingCount: summary.count,
        },
    ]));
};
