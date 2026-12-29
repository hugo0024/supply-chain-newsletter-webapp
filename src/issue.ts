// Editorial content lives here. The scene is independent of the issue's headlines and data.
export type Article = {
  heading: string
  intro: string
  sections: { label: string; text: string }[]
  credit: string
  url?: string
}

export const issue = {
  name: 'Supply Chain Weekly',
  issueNumber: '01',
  date: '13 Jan 2026',
  edition: 'Sample edition',
  cover: 'A record year for Singapore’s port.\nInside a $1M freight saving.',
  market: {
    category: 'Ocean freight  /  Singapore',
    link: 'Read the port report',
    title: 'Singapore’s\nrecord year',
    volume: 44.66,
    unit: 'M',
    measure: 'TEUs handled in 2025',
    comparison: '8.6% more than in 2024',
    article: {
      heading: 'Singapore’s busiest year in containers',
      intro:
        'Singapore handled 44.66 million twenty-foot equivalent units in 2025. That was 8.6% more than in 2024 and a new record for the port.',
      sections: [
        {
          label: 'What counts as a TEU?',
          text: 'A twenty-foot equivalent unit measures container capacity. A standard 20-foot container counts as one TEU. A 40-foot container counts as two.',
        },
        {
          label: 'Beyond the container terminal',
          text: 'Vessel arrivals also set a record. Ships calling at Singapore in 2025 had a combined gross tonnage of 3.22 billion, up 3.5% year over year.',
        },
        {
          label: 'Fuel demand',
          text: 'Ships bought 56.77 million tonnes of marine fuel in Singapore. Sales of alternative fuels rose to 1.95 million tonnes, compared with 1.35 million in 2024.',
        },
      ],
      credit: 'Maritime and Port Authority of Singapore, 13 January 2026',
      url: 'https://www.mpa.gov.sg/media-centre/details/singapore-posts-record-port-performance-in-2025-and-develops-future-readiness-through-industry-collaborations-for-2026',
    },
  },
  customer: {
    industry: 'Automotive',
    title: 'Supplying\n30 factories',
    summary:
      'An automotive supplier needed to get parts from Asia to Europe without relying on last-minute air freight.',
    article: {
      heading: 'Keeping 30 factories supplied',
      intro:
        'An automotive supplier sourced parts in Asia for factories across Europe. Too much inventory tied up cash, but a single missing part could stop a production line.',
      sections: [
        {
          label: 'The forecasting problem',
          text: 'The supplier lacked a reliable view of demand. Some parts piled up in warehouses while others had to be flown in at short notice to keep production running.',
        },
        {
          label: 'The information gap',
          text: 'Vendors used different systems to share data. It was difficult to see what they had shipped, what the warehouses held and how much each shipment cost.',
        },
        {
          label: 'What needed to change',
          text: 'The supplier needed to track individual parts from origin to warehouse, reconcile invoices and see where urgent freight was adding cost.',
        },
      ],
      credit: 'Yusen Logistics · Inventory Control for Automotive',
    },
  },
  outcome: {
    amount: '$1M+',
    label: 'saved on expedited shipments',
    summary: 'Yusen helped planners see which parts were in stock and which were still on the way.',
    article: {
      heading: 'Over US$1 million saved on expedited freight',
      intro:
        'Yusen Logistics brought shipment records and warehouse inventory together, giving planners a way to spot shortages earlier.',
      sections: [
        {
          label: 'Tracing each part',
          text: 'The team tracked material by part number around the clock. Planners could check stock at European warehouses alongside cargo in transit from Asia.',
        },
        {
          label: 'Coordinating suppliers',
          text: 'The origin team worked with suppliers to consolidate shipments. Purchase orders, electronic invoices and supporting documents went into one shared system.',
        },
        {
          label: 'Accounting for cost',
          text: 'Yusen’s European control tower consolidated invoices and allocated costs by part and pallet. The customer saved more than US$1 million on expedited shipments.',
        },
      ],
      credit: 'Yusen Logistics · Inventory Control for Automotive',
    },
  },
} satisfies {
  market: { article: Article } & Record<string, unknown>
  customer: { article: Article } & Record<string, unknown>
  outcome: { article: Article } & Record<string, unknown>
} & Record<string, unknown>
export const chapters = [
  { id: 'cover', label: 'Cover', title: issue.name },
  { id: 'market', label: 'Market news', title: issue.market.title },
  { id: 'story', label: 'Yusen story', title: issue.customer.title },
  { id: 'result', label: 'The result', title: issue.outcome.article.heading },
]
