export interface AuctionRoomRecord {
  auctionId: string;
  status: string;
  startsAt: string;
  endsAt: string;
  ceilingPriceMinor: number;
  minimumDecrementMinor: number;
  currencyCode: string;
  currentLowestOfferMinor: number | null;
  bidSequence: number;
  anonymousNumber: number | null;
}

export async function findAuctionRoom(
  database: D1Database,
  auctionId: string,
  supplierCompanyId: string,
): Promise<AuctionRoomRecord | null> {
  return database
    .prepare(
      `SELECT
         a.id AS auctionId,
         a.status AS status,
         a.starts_at AS startsAt,
         a.ends_at AS endsAt,
         a.ceiling_price_minor AS ceilingPriceMinor,
         a.minimum_decrement_minor AS minimumDecrementMinor,
         a.currency_code AS currencyCode,
         COALESCE(
           a.current_lowest_offer_minor,
           (SELECT MIN(b.amount_minor) FROM bids AS b WHERE b.auction_id = a.id)
         ) AS currentLowestOfferMinor,
         COALESCE(
           (SELECT MAX(b.bid_sequence) FROM bids AS b WHERE b.auction_id = a.id),
           0
         ) AS bidSequence,
         p.anonymous_number AS anonymousNumber
       FROM auctions AS a
       LEFT JOIN auction_participants AS p
         ON p.auction_id = a.id
        AND p.supplier_company_id = ?
       WHERE a.id = ?
       LIMIT 1`,
    )
    .bind(supplierCompanyId, auctionId)
    .first<AuctionRoomRecord>();
}
