import test from "node:test";
import assert from "node:assert/strict";
import slots from "../data/decisionSlots.json" with { type: "json" };
import { checkSlots, SLOT_EVIDENCE_PATTERNS } from "./slotChecker.js";

const selected = slots.filter((slot) => ["business_name_type", "number_of_pages", "revision_rounds", "deadline"].includes(slot.id));
const run = (requestText, extractedItems) => checkSlots({ requestText, extractedItems, slots: selected });
const find = (results, id) => results.find((item) => item.slotId === id);

test("confirms one slot with exact evidence", () => {
  const results = run("My business is ABC Bakery.", [{ slotId: "business_name_type", status: "Confirmed", value: "ABC Bakery", evidence: [{ value: "ABC Bakery", quote: "My business is ABC Bakery" }] }]);
  assert.equal(find(results, "business_name_type").status, "Confirmed");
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

test("rejects repeated slot IDs rather than creating duplicate result records", () => {
  const repeated = ["business_name_type", "business_name_type"].map((slotId) => ({ slotId, status: "Confirmed", value: "ABC", evidence: [{ value: "ABC", quote: "ABC" }] }));
  assert.throws(() => run("ABC", repeated), /Duplicate slotId/);
});

test("does not confirm fabricated quotes", () => {
  const results = run("My business is ABC Bakery.", [{ slotId: "business_name_type", status: "Confirmed", value: "XYZ Cafe", evidence: [{ value: "XYZ Cafe", quote: "My business is XYZ Cafe" }] }]);
  assert.equal(find(results, "business_name_type").status, "Missing");
  assert.equal(find(results, "business_name_type").evidence.length, 0);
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
      slotId: "business_name_type",
      status: "Confirmed",
      value: "ABC Bakery",
      evidence: [{
        value: "ABC Bakery",
        quote: "My business is XYZ Cafe",
      }],
    }]
  );

  assert.equal(find(results, "business_name_type").status, "Missing");
  assert.equal(find(results, "business_name_type").evidence.length, 0);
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
  assert.equal(find(results, "key_features").status, "Unclear");
  assert.equal(find(results, "key_features").value, null);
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
