import test from "node:test";
import assert from "node:assert/strict";
import slots from "../data/decisionSlots.json" with { type: "json" };
import { checkSlots, SLOT_EVIDENCE_PATTERNS } from "./slotChecker.js";

const selected = slots.filter((slot) => ["business_name", "number_of_pages", "revision_rounds", "deadline"].includes(slot.id));
const run = (requestText, extractedItems) => checkSlots({ requestText, extractedItems, slots: selected });
const find = (results, id) => results.find((item) => item.slotId === id);

test("confirms one slot with exact evidence", () => {
  const results = run("My business is ABC Bakery.", [{ slotId: "business_name", status: "Confirmed", value: "ABC Bakery", evidence: [{ value: "ABC Bakery", quote: "My business is ABC Bakery" }] }]);
  assert.equal(find(results, "business_name").status, "Confirmed");
});

test("combines multiple values belonging to the same slot", () => {
  const request = "The site must have a contact form and an enquiry form.";
  const results = checkSlots({ requestText: request, slots: [slots.find((s) => s.id === "contact_form")], extractedItems: [{ slotId: "contact_form", status: "Confirmed", value: "contact and enquiry forms", evidence: [{ value: "contact form", quote: "contact form" }, { value: "enquiry form", quote: "enquiry form" }] }] });
  assert.equal(results.length, 1);
  assert.equal(results[0].status, "Confirmed");
  assert.equal(results[0].value, "contact form; enquiry form");
  assert.equal(results[0].evidence.length, 2);
});

test("confirms compatible distinct values in a collection-style slot", () => {
  const request = "The website must include a gallery. It must also include a booking system.";
  const results = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "key_features")],
    extractedItems: [{
      slotId: "key_features",
      status: "Confirmed",
      value: null,
      evidence: [
        { value: "gallery", quote: "include a gallery" },
        { value: "booking system", quote: "include a booking system" },
      ],
    }],
  });

  assert.equal(results[0].status, "Confirmed");
  assert.equal(results[0].value, "gallery; booking system");
  assert.equal(results[0].evidence.length, 2);
});

test("preserves contradictory values as evidence in one slot", () => {
  const request = "I expect 2 rounds of revisions. Later, 3 rounds of revisions would be acceptable.";
  const results = run(request, [{ slotId: "revision_rounds", status: "Unclear", value: null, evidence: [{ value: "2 rounds", quote: "2 rounds of revisions" }, { value: "3 rounds", quote: "3 rounds of revisions would be acceptable" }] }]);
  const slot = find(results, "revision_rounds");
  assert.equal(slot.status, "Unclear");
  assert.equal(slot.value, null);
  assert.equal(slot.evidence.length, 2);
});

test("merges duplicate slot records without duplicating the final slot", () => {
  const request = "My business is ABC Bakery.";
  const repeated = [
    { slotId: "business_name", status: "Confirmed", value: "ABC Bakery", evidence: [{ value: "ABC Bakery", quote: "My business is ABC Bakery" }] },
    { slotId: "business_name", status: "Confirmed", value: "ABC Bakery", evidence: [{ value: "ABC Bakery", quote: "ABC Bakery" }] },
  ];
  const results = run(request, repeated);

  assert.equal(results.length, selected.length);
  assert.equal(find(results, "business_name").status, "Confirmed");
  assert.equal(find(results, "business_name").evidence.length, 2);
});

test("ignores an unknown slot instead of failing the complete extraction", () => {
  const request = "My business is ABC Bakery.";
  const results = run(request, [
    { slotId: "not_a_real_slot", status: "Confirmed", value: "invented", evidence: [{ value: "invented", quote: "invented" }] },
    { slotId: "business_name", status: "Confirmed", value: "ABC Bakery", evidence: [{ value: "ABC Bakery", quote: "My business is ABC Bakery" }] },
  ]);

  assert.equal(find(results, "business_name").status, "Confirmed");
});

test("does not confirm fabricated quotes", () => {
  const results = run("My business is ABC Bakery.", [{ slotId: "business_name", status: "Confirmed", value: "XYZ Cafe", evidence: [{ value: "XYZ Cafe", quote: "My business is XYZ Cafe" }] }]);
  assert.equal(find(results, "business_name").status, "Missing");
  assert.equal(find(results, "business_name").evidence.length, 0);
});

test("does not accept a page count as a deadline", () => {
  const results = run("Make 3 pages for my website.", [{ slotId: "deadline", status: "Confirmed", value: "3 pages", evidence: [{ value: "3 pages", quote: "Make 3 pages" }] }]);
  assert.equal(find(results, "deadline").status, "Unclear");
});

test("marks absent slots Missing for the rule-based fallback", () => {
  const results = run("Website.", []);
  assert.equal(find(results, "deadline").status, "Missing");
});

test("handles very short and contradictory input without inventing evidence", () => {
  assert.equal(find(run("Hi", []), "number_of_pages").status, "Missing");
});

test("retains an exact quote but downgrades a paraphrased value", () => {
  const request = "I will provide the text and photographs.";

  const results = checkSlots({
    requestText: request,
    slots: [slots.find((s) => s.id === "images_video_supplier")],
    extractedItems: [{
      slotId: "images_video_supplier",
      status: "Confirmed",
      value: "I will provide the photographs",
      evidence: [{
        value: "I will provide the photographs",
        quote: "I will provide the text and photographs",
      }],
    }],
  });

  assert.equal(results[0].evidence.length, 1);
  assert.equal(
    results[0].evidence[0].quote,
    "I will provide the text and photographs"
  );
  assert.equal(results[0].evidence[0].value, null);
  assert.equal(results[0].status, "Unclear");
  assert.equal(results[0].value, null);
});

test("does not confirm a list when the extracted value omits words", () => {
  const request =
    "The pages must be Home, About, Menu, Gallery and Contact.";

  const results = checkSlots({
    requestText: request,
    slots: [slots.find((s) => s.id === "page_list")],
    extractedItems: [{
      slotId: "page_list",
      status: "Confirmed",
      value: "Home, About, Menu, Gallery, Contact",
      evidence: [{
        value: "Home, About, Menu, Gallery, Contact",
        quote: "Home, About, Menu, Gallery and Contact",
      }],
    }],
  });

  assert.equal(results[0].evidence.length, 1);
  assert.equal(results[0].evidence[0].value, null);
  assert.equal(results[0].status, "Unclear");
});

test("still rejects evidence with a fabricated quote", () => {
  const results = run(
    "My business is ABC Bakery.",
    [{
      slotId: "business_name",
      status: "Confirmed",
      value: "ABC Bakery",
      evidence: [{
        value: "ABC Bakery",
        quote: "My business is XYZ Cafe",
      }],
    }]
  );

  assert.equal(find(results, "business_name").status, "Missing");
  assert.equal(find(results, "business_name").evidence.length, 0);
});

test("defines a semantic evidence guard for every decision slot", () => {
  assert.equal(slots.length, 47);
  assert.deepEqual(
    Object.keys(SLOT_EVIDENCE_PATTERNS).sort(),
    slots.map((slot) => slot.id).sort()
  );
});

test("does not confirm a page-count quote when assigned to any other slot", () => {
  const requestText = "The website should have 4 pages.";

  for (const slot of slots) {
    const result = checkSlots({
      requestText,
      slots: [slot],
      extractedItems: [{
        slotId: slot.id,
        status: "Confirmed",
        value: "4 pages",
        evidence: [{ value: "4 pages", quote: requestText }],
      }],
    })[0];

    if (slot.id === "number_of_pages") {
      assert.equal(result.status, "Confirmed", slot.id);
    } else {
      assert.notEqual(result.status, "Confirmed", slot.id);
    }
  }
});


test("does not confirm a vague description hidden by a narrower extracted value", () => {
  const request = "The website should have a modern design.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "look_and_feel")],
    extractedItems: [{
      slotId: "look_and_feel",
      status: "Confirmed",
      value: "design",
      evidence: [{ value: "design", quote: "a modern design" }],
    }],
  })[0];

  assert.equal(result.status, "Unclear");
  assert.equal(result.value, null);
});

test("does not let a vague usability requirement downgrade a coordinated gallery requirement", () => {
  const request = "The site must be easy to use and include a gallery.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "key_features")],
    extractedItems: [{
      slotId: "key_features",
      status: "Confirmed",
      value: "gallery",
      evidence: [{ value: "gallery", quote: "include a gallery" }],
    }],
  })[0];

  assert.equal(result.status, "Confirmed");
  assert.equal(result.value, "gallery");
});


test("does not inherit vague wording from a separate coordinated requirement", () => {
  const request = "Build a modern website and include a gallery.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "key_features")],
    extractedItems: [{
      slotId: "key_features",
      status: "Confirmed",
      value: "gallery",
      evidence: [{ value: "gallery", quote: "include a gallery" }],
    }],
  })[0];

  assert.equal(result.status, "Confirmed");
  assert.equal(result.value, "gallery");
});

test("does not let a vague requirement downgrade a separate concrete sentence", () => {
  const request = "Build a modern website. Include a gallery.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "key_features")],
    extractedItems: [{
      slotId: "key_features",
      status: "Confirmed",
      value: "gallery",
      evidence: [{ value: "gallery", quote: "Include a gallery" }],
    }],
  })[0];

  assert.equal(result.status, "Confirmed");
  assert.equal(result.value, "gallery");
});

test("does not inherit multiple vague design terms into a coordinated gallery requirement", () => {
  const request = "Build a modern, stylish website and include a gallery.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "key_features")],
    extractedItems: [{
      slotId: "key_features",
      status: "Confirmed",
      value: "gallery",
      evidence: [{ value: "gallery", quote: "include a gallery" }],
    }],
  })[0];

  assert.equal(result.status, "Confirmed");
  assert.equal(result.value, "gallery");
});

test("confirms a concrete requirement when its source sentence has no vague terms", () => {
  const request = "The website must include a searchable product catalogue.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "key_features")],
    extractedItems: [{
      slotId: "key_features",
      status: "Confirmed",
      value: "searchable product catalogue",
      evidence: [{
        value: "searchable product catalogue",
        quote: "include a searchable product catalogue",
      }],
    }],
  })[0];

  assert.equal(result.status, "Confirmed");
  assert.equal(result.value, "searchable product catalogue");
});


test("separates vague design and concrete gallery requirements in one sentence", () => {
  const request = "Build a modern website and include a gallery.";
  const results = checkSlots({
    requestText: request,
    slots: [
      slots.find((slot) => slot.id === "look_and_feel"),
      slots.find((slot) => slot.id === "key_features"),
    ],
    extractedItems: [
      {
        slotId: "look_and_feel",
        status: "Confirmed",
        value: "modern",
        evidence: [{ value: "modern", quote: "modern website" }],
      },
      {
        slotId: "key_features",
        status: "Confirmed",
        value: "gallery",
        evidence: [{ value: "gallery", quote: "include a gallery" }],
      },
    ],
  });

  assert.equal(find(results, "look_and_feel").status, "Unclear");
  assert.equal(find(results, "look_and_feel").value, null);
  assert.equal(find(results, "key_features").status, "Confirmed");
  assert.equal(find(results, "key_features").value, "gallery");
});

test("keeps the same independent results when requirements are separate sentences", () => {
  const request = "Build a modern website. Include a gallery.";
  const results = checkSlots({
    requestText: request,
    slots: [
      slots.find((slot) => slot.id === "look_and_feel"),
      slots.find((slot) => slot.id === "key_features"),
    ],
    extractedItems: [
      {
        slotId: "look_and_feel",
        status: "Confirmed",
        value: "modern",
        evidence: [{ value: "modern", quote: "modern website" }],
      },
      {
        slotId: "key_features",
        status: "Confirmed",
        value: "gallery",
        evidence: [{ value: "gallery", quote: "Include a gallery" }],
      },
    ],
  });

  assert.equal(find(results, "look_and_feel").status, "Unclear");
  assert.equal(find(results, "key_features").status, "Confirmed");
  assert.equal(find(results, "key_features").value, "gallery");
});


test("marks both requirements unclear when each associated clause is vague", () => {
  const request = "Build a modern website and include a modern gallery.";
  const results = checkSlots({
    requestText: request,
    slots: [
      slots.find((slot) => slot.id === "look_and_feel"),
      slots.find((slot) => slot.id === "key_features"),
    ],
    extractedItems: [
      {
        slotId: "look_and_feel",
        status: "Confirmed",
        value: "modern",
        evidence: [{ value: "modern", quote: "modern website" }],
      },
      {
        slotId: "key_features",
        status: "Confirmed",
        value: "gallery",
        evidence: [{ value: "gallery", quote: "modern gallery" }],
      },
    ],
  });

  assert.equal(find(results, "look_and_feel").status, "Unclear");
  assert.equal(find(results, "look_and_feel").value, null);
  assert.equal(find(results, "key_features").status, "Confirmed");
  assert.equal(find(results, "key_features").value, "gallery");
});

test("does not confirm a slot using evidence that spans coordinated clauses", () => {
  const request = "Build a modern website and include a gallery.";
  const spanningQuote = "modern website and include a gallery";
  const results = checkSlots({
    requestText: request,
    slots: [
      slots.find((slot) => slot.id === "look_and_feel"),
      slots.find((slot) => slot.id === "key_features"),
    ],
    extractedItems: [
      {
        slotId: "look_and_feel",
        status: "Confirmed",
        value: "modern",
        evidence: [{ value: "modern", quote: spanningQuote }],
      },
      {
        slotId: "key_features",
        status: "Confirmed",
        value: "gallery",
        evidence: [{ value: "gallery", quote: spanningQuote }],
      },
    ],
  });

  assert.equal(find(results, "look_and_feel").status, "Unclear");
  assert.equal(find(results, "look_and_feel").value, null);
  assert.equal(find(results, "key_features").status, "Unclear");
  assert.equal(find(results, "key_features").value, null);
});

// Adversarial coverage: exact quotes must still be rejected when assigned to
// a semantically different decision slot.
test("rejects genuine quotes assigned to overlapping but incorrect slots", () => {
  const cases = [
    {
      request: "The client wants customers to book appointments online.",
      correctSlot: "main_call_to_action",
      wrongSlots: ["business_offers"],
      value: "book appointments online",
      quote: "book appointments online",
    },
    {
      request: "The bakery sells cakes and pastries.",
      correctSlot: "business_offers",
      wrongSlots: ["main_call_to_action"],
      value: "sells cakes and pastries",
      quote: "The bakery sells cakes and pastries.",
    },
    {
      request: "The website should allow visitors to subscribe to our newsletter.",
      correctSlot: "main_call_to_action",
      wrongSlots: ["business_offers"],
      value: "subscribe to our newsletter",
      quote: "subscribe to our newsletter",
    },
    {
      request: "The client will provide the logo.",
      correctSlot: "logo_brand_assets",
      wrongSlots: ["business_offers", "target_audience"],
      value: "logo",
      quote: "provide the logo",
    },
    {
      request: "The website is intended for university students.",
      correctSlot: "target_audience",
      wrongSlots: ["text_supplier"],
      value: "university students",
      quote: "intended for university students",
    },
    {
      request: "The developer will write all website content.",
      correctSlot: "text_supplier",
      wrongSlots: ["target_audience", "business_offers"],
      value: "write all website content",
      quote: "The developer will write all website content.",
    },
  ];

  for (const scenario of cases) {
    const correct = checkSlots({
      requestText: scenario.request,
      slots: [slots.find((slot) => slot.id === scenario.correctSlot)],
      extractedItems: [{
        slotId: scenario.correctSlot,
        status: "Confirmed",
        value: scenario.value,
        evidence: [{ value: scenario.value, quote: scenario.quote }],
      }],
    })[0];

    for (const wrongSlot of scenario.wrongSlots) {
      const result = checkSlots({
        requestText: scenario.request,
        slots: [slots.find((slot) => slot.id === wrongSlot)],
        extractedItems: [{
          slotId: wrongSlot,
          status: "Confirmed",
          value: scenario.value,
          evidence: [{ value: scenario.value, quote: scenario.quote }],
        }],
      })[0];
      assert.notEqual(result.status, "Confirmed", `${wrongSlot}: ${scenario.request}`);
      assert.equal(result.value, null);
    }

    assert.equal(correct.status, "Confirmed", `expected valid slot ${scenario.correctSlot}`);
  }
});

test("one incorrectly assigned evidence item downgrades the whole slot", () => {
  const request = "The bakery sells cakes. The website should allow visitors to subscribe to our newsletter.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "business_offers")],
    extractedItems: [{
      slotId: "business_offers",
      status: "Confirmed",
      value: null,
      evidence: [
        { value: "sells cakes", quote: "The bakery sells cakes." },
        { value: "subscribe to our newsletter", quote: "subscribe to our newsletter" },
      ],
    }],
  })[0];

  assert.equal(result.status, "Unclear");
  assert.equal(result.value, null);
  assert.equal(result.evidence.length, 2);
});

test("a genuine quote with no matching decision-slot meaning is not confirmed", () => {
  const request = "The client prefers blue.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "business_offers")],
    extractedItems: [{
      slotId: "business_offers",
      status: "Confirmed",
      value: "blue",
      evidence: [{ value: "blue", quote: "prefers blue" }],
    }],
  })[0];

  assert.equal(result.status, "Unclear");
  assert.equal(result.value, null);
});

test("very short requests leave every unsupported decision slot Missing", () => {
  const results = checkSlots({ requestText: "Hi.", extractedItems: [], slots });
  assert.equal(results.length, slots.length);
  assert.ok(results.every((result) => result.status === "Missing"));
  assert.ok(results.every((result) => result.value === null));
});

test("validator downgrades a Confirmed extraction containing contradictory deadlines", () => {
  const request = "The website must launch by 1 June. The launch date is actually 15 June.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "deadline")],
    extractedItems: [{
      slotId: "deadline",
      status: "Confirmed",
      value: "1 June; 15 June",
      evidence: [
        { value: "1 June", quote: "launch by 1 June" },
        { value: "15 June", quote: "launch date is actually 15 June" },
      ],
    }],
  })[0];

  assert.equal(result.status, "Unclear");
  assert.equal(result.value, null);
  assert.equal(result.evidence.length, 2);
});

test("paraphrased extracted evidence cannot be confirmed without an exact value in its quote", () => {
  const request = "The developer will write all website content.";
  const quote = "The developer will write all website content.";
  assert.equal(SLOT_EVIDENCE_PATTERNS.text_supplier.test(quote), true);
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "text_supplier")],
    extractedItems: [{
      slotId: "text_supplier",
      status: "Confirmed",
      value: "The developer is responsible for writing the complete website copy",
      evidence: [{
        value: "The developer is responsible for writing the complete website copy",
        quote: "The developer will write all website content",
      }],
    }],
  })[0];

  assert.equal(result.status, "Unclear");
  assert.equal(result.value, null);
  assert.equal(result.evidence[0].value, null);
});


test("one fabricated evidence item downgrades an otherwise genuine extraction", () => {
  const request = "The bakery sells cakes.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "business_offers")],
    extractedItems: [{
      slotId: "business_offers",
      status: "Confirmed",
      value: "cakes; shoes",
      evidence: [
        { value: "cakes", quote: "The bakery sells cakes." },
        { value: "shoes", quote: "The bakery sells shoes." },
      ],
    }],
  })[0];

  assert.equal(result.status, "Unclear");
  assert.equal(result.value, null);
  // The authentic quote remains available for review; fabricated evidence is discarded.
  assert.equal(result.evidence.length, 1);
  assert.equal(result.evidence[0].quote, "The bakery sells cakes.");
});

test("rejects hallucinated confirmations for all slots on a one-word request", () => {
  const extractedItems = slots.map((slot) => ({
    slotId: slot.id,
    status: "Confirmed",
    value: "invented requirement",
    evidence: [{
      value: "invented requirement",
      quote: "The website must include a gallery.",
    }],
  }));

  const results = checkSlots({
    requestText: "Hi.",
    extractedItems,
    slots,
  });

  assert.equal(results.length, 47);
  assert.ok(results.every((result) => result.status === "Missing"));
  assert.ok(results.every((result) => result.value === null));
});
test("does not let a negative requirement contaminate a separate positive requirement", () => {
  const request = "We do not need copywriting, but we do need online payments.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "online_selling_payments")],
    extractedItems: [{
      slotId: "online_selling_payments",
      status: "Confirmed",
      value: "online payments",
      evidence: [{ value: "online payments", quote: request }],
    }],
  })[0];

  assert.equal(result.status, "Confirmed");
  assert.equal(result.value, "online payments");
});

test("does not treat the deadline phrase 'no later than' as a negation", () => {
  const request = "The website must launch no later than 30 June 2027.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "deadline")],
    extractedItems: [{
      slotId: "deadline",
      status: "Confirmed",
      value: "30 June 2027",
      evidence: [{ value: "30 June 2027", quote: request }],
    }],
  })[0];

  assert.equal(result.status, "Confirmed");
  assert.equal(result.value, "30 June 2027");
});

test("does not confirm a positive feature when the client explicitly rejects it", () => {
  const request = "We do not want online payments.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "online_selling_payments")],
    extractedItems: [{
      slotId: "online_selling_payments",
      status: "Confirmed",
      value: "online payments",
      evidence: [{ value: "online payments", quote: request }],
    }],
  })[0];

  assert.equal(result.status, "Unclear");
  assert.equal(result.value, null);
});

test("rejects a number that only appears as part of a larger number", () => {
  const request = "The website must have 100 pages.";

  const result = run(request, [{
    slotId: "number_of_pages",
    status: "Confirmed",
    value: "10",
    evidence: [{
      value: "10",
      quote: "100 pages",
    }],
  }]);

  const slot = find(result, "number_of_pages");

  assert.equal(slot.status, "Unclear");
  assert.equal(slot.value, null);
  assert.equal(slot.evidence.length, 1);
  assert.equal(slot.evidence[0].value, null);
});

test("accepts a number that appears as a complete token in its quote", () => {
  const request = "The website must have 10 pages.";

  const result = run(request, [{
    slotId: "number_of_pages",
    status: "Confirmed",
    value: "10",
    evidence: [{
      value: "10",
      quote: "10 pages",
    }],
  }]);

  const slot = find(result, "number_of_pages");

  assert.equal(slot.status, "Confirmed");
  assert.equal(slot.value, "10");
});
test("recognises explicit requirements from the Crumb & Co. bakery request", () => {
  const cases = [
    {
      id: "business_name",
      quote: "I own a bakery called Crumb & Co.",
      value: "Crumb & Co.",
    },
    {
      id: "location_market",
      quote: "We serve customers across Bengaluru.",
      value: "Bengaluru",
    },
    {
      id: "competitors_inspiration",
      quote: "I like the websites of Magnolia Bakery and Theobroma",
      value: "Magnolia Bakery and Theobroma",
    },
    {
      id: "page_list",
      quote: "The website should have exactly 5 pages: Home, About Us, Menu, Gallery and Contact.",
      value: "Home, About Us, Menu, Gallery and Contact",
    },
    {
      id: "key_features",
      quote: "It must include a product gallery, a contact form and an enquiry form.",
      value: "product gallery",
    },
    {
      id: "integrations",
      quote: "Include Instagram integration and a Google Maps location.",
      value: "Instagram integration and a Google Maps location",
    },
    {
      id: "multiple_languages",
      quote: "The website must be in English and Kannada.",
      value: "English and Kannada",
    },
    {
      id: "fonts",
      quote: "Use Poppins for headings and Open Sans for body text.",
      value: "Poppins for headings and Open Sans for body text",
    },
    {
      id: "reference_websites",
      quote: "I like the websites of Magnolia Bakery and Theobroma",
      value: "Magnolia Bakery and Theobroma",
    },
    {
      id: "text_supplier",
      quote: "I will provide all website text and product photographs.",
      value: "I will provide all website text",
    },
    {
      id: "deadline",
      quote: "The website must launch by 30 January 2027.",
      value: "30 January 2027",
    },
    {
      id: "milestones",
      quote: "I would like a design milestone by 15 January",
      value: "design milestone by 15 January",
    },
    {
      id: "payment_terms",
      quote: "Payment will be 30% upfront, 40% after design approval and 30% after final delivery.",
      value: "30% upfront, 40% after design approval and 30% after final delivery",
    },
    {
      id: "definition_of_done",
      quote: "The project is complete when all 5 pages and agreed features work, payments are functional, and the website is deployed.",
      value: "all 5 pages and agreed features work, payments are functional, and the website is deployed",
    },
  ];

  for (const scenario of cases) {
    const result = checkSlots({
      requestText: scenario.quote,
      slots: [slots.find((slot) => slot.id === scenario.id)],
      extractedItems: [{
        slotId: scenario.id,
        status: "Confirmed",
        value: scenario.value,
        evidence: [{
          value: scenario.value,
          quote: scenario.quote,
        }],
      }],
    })[0];

    assert.equal(
      result.status,
      "Confirmed",
      `${scenario.id} should recognise its explicit evidence`
    );
  }
});
test("upgrades explicit business name, business description, and direct location even when AI says Unclear", () => {
  const request = "GreenLeaf Cafe, a vegetarian cafe in Manipal.";
  const selectedSlots = slots.filter((slot) =>
    ["business_name", "business_offers", "location_market"].includes(slot.id)
  );
  const results = checkSlots({
    requestText: request,
    slots: selectedSlots,
    extractedItems: [
      { slotId: "business_name", status: "Unclear", value: "GreenLeaf Cafe", evidence: [{ value: "GreenLeaf Cafe", quote: "GreenLeaf Cafe" }] },
      { slotId: "business_offers", status: "Unclear", value: "vegetarian cafe", evidence: [{ value: "vegetarian cafe", quote: "a vegetarian cafe" }] },
      { slotId: "location_market", status: "Unclear", value: "Manipal", evidence: [{ value: "Manipal", quote: "in Manipal" }] },
    ],
  });

  assert.deepEqual(results.map((item) => item.status), ["Confirmed", "Confirmed", "Confirmed"]);
  assert.equal(results[0].value, "GreenLeaf Cafe");
  assert.equal(results[1].value, "vegetarian cafe");
  assert.equal(results[2].value, "Manipal");
});

test("extracts business name separately from a stated business description", () => {
  const request = "UrbanNest, a home decor business based in Bengaluru.";
  const selectedSlots = slots.filter((slot) =>
    ["business_name", "business_offers", "location_market"].includes(slot.id)
  );
  const results = checkSlots({
    requestText: request,
    slots: selectedSlots,
    extractedItems: [
      { slotId: "business_name", status: "Confirmed", value: "UrbanNest", evidence: [{ value: "UrbanNest", quote: "UrbanNest" }] },
      { slotId: "business_offers", status: "Confirmed", value: "home decor business", evidence: [{ value: "home decor business", quote: "a home decor business" }] },
      { slotId: "location_market", status: "Confirmed", value: "Bengaluru", evidence: [{ value: "Bengaluru", quote: "based in Bengaluru" }] },
    ],
  });

  assert.deepEqual(results.map((item) => item.status), ["Confirmed", "Confirmed", "Confirmed"]);
  assert.equal(results[0].value, "UrbanNest");
  assert.equal(results[1].value, "home decor business");
});

test("validates each explicitly named technology independently", () => {
  const request = "Use React for the frontend and Node.js with Express for the backend. Use MongoDB for the database.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "platform_tech_stack")],
    extractedItems: [{
      slotId: "platform_tech_stack",
      status: "Unclear",
      value: null,
      evidence: ["React", "Node.js", "Express", "MongoDB"].map((technology) => ({
        value: technology,
        quote: technology,
      })),
    }],
  })[0];

  assert.equal(result.status, "Confirmed");
  assert.equal(result.value, "React; Node.js; Express; MongoDB");
});

test("recognises a delivery-required-by date as an explicit deadline", () => {
  const request = "Delivery is required by 15 February 2027.";
  const result = checkSlots({
    requestText: request,
    slots: [slots.find((slot) => slot.id === "deadline")],
    extractedItems: [{
      slotId: "deadline",
      status: "Unclear",
      value: "15 February 2027",
      evidence: [{ value: "15 February 2027", quote: request }],
    }],
  })[0];

  assert.equal(result.status, "Confirmed");
  assert.equal(result.value, "15 February 2027");
});

test("recognises explicit e-commerce and admin capabilities as confirmed features", () => {
  const request = "Customers can browse products by category, search for products, add items to their cart and place orders. The admin should be able to add products, update prices, manage inventory and view orders.";
  const selectedSlots = slots.filter((slot) =>
    ["key_features", "online_selling_payments", "content_management"].includes(slot.id)
  );
  const results = checkSlots({
    requestText: request,
    slots: selectedSlots,
    extractedItems: [
      {
        slotId: "key_features",
        status: "Unclear",
        value: null,
        evidence: [
          "browse products by category",
          "search for products",
          "add items to their cart",
          "place orders",
          "manage inventory",
          "update prices",
          "view orders",
        ].map((value) => ({ value, quote: value })),
      },
      {
        slotId: "online_selling_payments",
        status: "Unclear",
        value: "add items to their cart; place orders",
        evidence: [
          { value: "add items to their cart", quote: "add items to their cart" },
          { value: "place orders", quote: "place orders" },
        ],
      },
      {
        slotId: "content_management",
        status: "Unclear",
        value: "admin add and manage products, prices, inventory and orders",
        evidence: [{ value: "admin should be able to add products, update prices, manage inventory and view orders", quote: "The admin should be able to add products, update prices, manage inventory and view orders" }],
      },
    ],
  });

  assert.deepEqual(results.map((item) => item.status), ["Confirmed", "Confirmed", "Confirmed"]);
});

test("does not mistake a location or generic title-case phrase for a standalone business name", () => {
  const selected = [slots.find((slot) => slot.id === "business_name")];
  for (const requestText of ["Udupi", "Our main competitor is Green Oven", "Build the website using WordPress"]) {
    const result = checkSlots({
      requestText,
      slots: selected,
      extractedItems: [{
        slotId: "business_name",
        status: "Confirmed",
        value: requestText,
        evidence: [{ value: requestText, quote: requestText }],
      }],
    })[0];
    assert.notEqual(result.status, "Confirmed", requestText);
  }
});

test("LOCOPOCO request confirms concrete values without vague-word contamination", () => {
  const request = "I need a modern 5-page website for my bakery named LOCOPOCO. It should launch by 30 June 2026 and have online payments. My budget is ₹50,000";
  const extractedItems = [
    { slotId: "business_name", status: "Confirmed", value: "LOCOPOCO", evidence: [{ value: "LOCOPOCO", quote: "bakery named LOCOPOCO" }] },
    { slotId: "business_offers", status: "Confirmed", value: "bakery", evidence: [{ value: "bakery", quote: "my bakery" }] },
    { slotId: "number_of_pages", status: "Confirmed", value: "5", evidence: [{ value: "5", quote: "5-page website" }] },
    { slotId: "look_and_feel", status: "Confirmed", value: "modern", evidence: [{ value: "modern", quote: "modern" }] },
    { slotId: "deadline", status: "Confirmed", value: "30 June 2026", evidence: [{ value: "30 June 2026", quote: "launch by 30 June 2026" }] },
    { slotId: "online_selling_payments", status: "Confirmed", value: "online payments", evidence: [{ value: "online payments", quote: "have online payments" }] },
    { slotId: "budget", status: "Confirmed", value: "₹50,000", evidence: [{ value: "₹50,000", quote: "budget is ₹50,000" }] },
  ];

  const results = checkSlots({ requestText: request, extractedItems, slots });
  const expected = {
    business_name: "Confirmed",
    business_offers: "Confirmed",
    number_of_pages: "Confirmed",
    look_and_feel: "Unclear",
    deadline: "Confirmed",
    online_selling_payments: "Confirmed",
    budget: "Confirmed",
  };

  for (const [slotId, status] of Object.entries(expected)) {
    assert.equal(find(results, slotId).status, status, slotId);
  }
  assert.equal(find(results, "business_name").value, "LOCOPOCO");
  assert.equal(find(results, "business_offers").value, "bakery");
  assert.equal(find(results, "number_of_pages").value, "5");
  assert.equal(find(results, "look_and_feel").value, null);
});

const spacingSlots = [
  { id: "budget", category: "c", label: "Budget", question: "q" },
  { id: "platform_tech_stack", category: "c", label: "Platform", question: "q" },
];

const spacingStatus = (requestText, slotId, value, quote) =>
  checkSlots({
    requestText,
    slots: spacingSlots,
    extractedItems: [{ slotId, status: "Confirmed", value, evidence: [{ value, quote }] }],
  }).find((result) => result.slotId === slotId).status;

test("a vague sentence does not spread when the space after a period is missing", () => {
  for (const text of [
    "Make it beautiful.The budget is ₹15,000.",
    "The budget is ₹15,000.Make it beautiful.",
  ]) {
    assert.equal(spacingStatus(text, "budget", "₹15,000", "The budget is ₹15,000"), "Confirmed");
  }
});

test("dotted technology names are not split into sentences", () => {
  const quote = "Use ASP.NET for the backend platform.";
  assert.equal(spacingStatus(quote, "platform_tech_stack", "ASP.NET", quote), "Confirmed");
});
