
$secureKey = Read-Host "Enter your Adaption API key" -AsSecureString
$apiKey = [System.Net.NetworkCredential]::new("", $secureKey).Password

$sampleRequest = @'
I own a bakery called Crumb & Co. in Bengaluru. We sell cakes, pastries, breads and custom celebration cakes. Our target customers are families, young professionals and people ordering cakes for special occasions. We serve customers across Bengaluru.

I like the websites of Magnolia Bakery and Theobroma, particularly their product galleries and clear menus. The main goal is to increase online orders. A secondary goal is to attract customers to our physical store. We will measure success through monthly online orders and contact enquiries. The main call to action should be "Order Now".

The website should have exactly 5 pages: Home, About Us, Menu, Gallery and Contact. It must include a product gallery, a contact form and an enquiry form. Customers should be able to place orders and pay online using UPI and credit cards. I also need an admin area to update products and prices. Include Instagram integration and a Google Maps location. The website must be in English and Kannada.

I want a modern design, but I haven't decided what that should look like yet. Our preferred colours are cream and dark brown. We have a logo in PNG format and a brand colour guide. Use Poppins for headings and Open Sans for body text. The website should work on mobile phones and tablets.

I will provide all website text and product photographs. I do not need copywriting services. All content will be ready by 10 January 2027. We need a privacy policy and terms and conditions.

I prefer WordPress. I already own the domain crumbandco.in, but I have not arranged hosting yet. Basic SEO is required. I want Google Analytics installed. The website must support Chrome, Firefox and Safari, and should meet basic accessibility requirements. It must use HTTPS and load within 3 seconds.

My budget is ₹80,000. The website must launch by 30 January 2027. I would like a design milestone by 15 January and a working website by 25 January. Payment will be 30% upfront, 40% after design approval and 30% after final delivery.

The project is urgent because we have a promotional campaign starting on 1 February 2027. I will be the main point of contact. Please communicate through email at every major milestone.

I expect 2 rounds of revisions. Later in the discussion, I also said that 3 rounds of revisions would be acceptable. I will review the design and approve it before development begins. The project is complete when all 5 pages and agreed features work, payments are functional, and the website is deployed.

I need 30 days of post-launch support. At handover, provide the source files, WordPress admin credentials, hosting access and basic documentation.
'@

$systemPrompt = @'
You are BriefReady's structured information extraction component.

Extract only information explicitly stated in the user's project request.
Do not infer, invent, assume, or fill missing information.

For every extracted item:
- Use Confirmed only for a specific, explicitly stated value.
- Use Unclear when the topic is mentioned but its value is ambiguous or incomplete.
- Omit information that is not mentioned.
- Use only the slot IDs allowed by the JSON schema.
- Include an exact, continuous quote copied from the user's request.
- Never use ellipses, paraphrase, or modify the quote.

DUPLICATE PREVENTION:
- Return each distinct piece of evidence only once.
- Never repeat an identical item.
- Do not create multiple copies to fill the output.
- Do not repeat an item merely because it relates to multiple aspects of a slot.
- If the request contains genuinely contradictory statements, preserve both as separate items with their respective exact quotes.
- Do not remove genuine contradictions.

Return only the JSON structure required by the schema.
Do not write a project brief, recommendations, or explanations.
'@

$schema = @{
    type = "object"
    properties = @{
        items = @{
            type = "array"
            items = @{
                type = "object"
                properties = @{
                    slotId = @{
                        type = "string"
                        enum = @(
                            "business_name_type",
                            "business_offers",
                            "target_audience",
                            "location_market",
                            "competitors_inspiration",
                            "primary_goal",
                            "secondary_goals",
                            "success_measurement",
                            "main_call_to_action",
                            "number_of_pages",
                            "page_list",
                            "key_features",
                            "contact_form",
                            "online_selling_payments",
                            "content_management",
                            "integrations",
                            "multiple_languages",
                            "look_and_feel",
                            "colour_palette",
                            "logo_brand_assets",
                            "fonts",
                            "reference_websites",
                            "mobile_tablet_support",
                            "text_supplier",
                            "images_video_supplier",
                            "copywriting",
                            "content_ready_date",
                            "legal_pages",
                            "platform_tech_stack",
                            "domain_name",
                            "hosting",
                            "seo",
                            "analytics",
                            "accessibility_browser_support",
                            "security_performance",
                            "budget",
                            "deadline",
                            "milestones",
                            "payment_terms",
                            "rush_priority",
                            "main_contact",
                            "communication_channel",
                            "revision_rounds",
                            "approval_process",
                            "definition_of_done",
                            "post_launch_support",
                            "ownership_handover"
                        )
                    }
                    status = @{
                        type = "string"
                        enum = @("Confirmed", "Unclear")
                    }
                    value = @{
                        type = @("string", "null")
                    }
                    quote = @{ type = "string" }
                }
                required = @("slotId", "status", "value", "quote")
                additionalProperties = $false
            }
        }
    }
    required = @("items")
    additionalProperties = $false
}

$body = @{
    model = "deepseek-v4-flash"
    messages = @(
        @{ role = "system"; content = $systemPrompt }
        @{ role = "user"; content = $sampleRequest }
    )
    response_format = @{
        type = "json_schema"
        json_schema = @{
            name = "briefready_extraction"
            strict = $true
            schema = $schema
        }
    }
    reasoning_effort = "none"
    max_completion_tokens = 4000
    store = $false
} | ConvertTo-Json -Depth 20

try {
    $response = Invoke-RestMethod `
        -Uri "https://api.prod.adaptionlabs.ai/api/v1/chat/completions" `
        -Method Post `
        -Headers @{ Authorization = "Bearer $apiKey" } `
        -ContentType "application/json" `
        -Body $body

Write-Host "`n--- JSON STRUCTURE VALIDATION ---"

try {
    $rawOutput = $response.choices[0].message.content
    $parsed = $rawOutput | ConvertFrom-Json -ErrorAction Stop

    # Root must contain exactly one property: items
    $rootProperties = @($parsed.PSObject.Properties.Name)

    if ($rootProperties.Count -ne 1 -or $rootProperties[0] -ne "items") {
        throw "Root must contain only the 'items' property."
    }

    if ($null -eq $parsed.items -or $parsed.items -isnot [array]) {
        throw "'items' must be an array."
    }

    $expectedFields = @("slotId", "status", "value", "quote")
    $seenItems = [System.Collections.Generic.HashSet[string]]::new(
    [System.StringComparer]::Ordinal
    )

    $duplicateCount = 0

    foreach ($item in $parsed.items) {
        $actualFields = @($item.PSObject.Properties.Name)

        if ($actualFields.Count -ne 4 -or
            (Compare-Object ($expectedFields | Sort-Object) ($actualFields | Sort-Object))) {
            throw "An item has missing or unexpected fields."
        }

        if ($item.slotId -isnot [string] -or
            [string]::IsNullOrWhiteSpace($item.slotId)) {
            throw "slotId must be a non-empty string."
        }

        if ($item.status -notin @("Confirmed", "Unclear")) {
            throw "Invalid status: $($item.status)"
        }

        if ($null -ne $item.value -and $item.value -isnot [string]) {
            throw "value must be a string or null."
        }

        if ($item.quote -isnot [string]) {
            throw "quote must be a string."
        }
        # A quote must be non-empty and exist exactly in the original request.
        if ([string]::IsNullOrWhiteSpace($item.quote)) {
            throw "An item has an empty quote."
        }

        if (-not $sampleRequest.Contains($item.quote)) {
            throw "Invalid evidence quote for slot '$($item.slotId)': quote is not an exact substring of the request."
        }

        # Detect identical records without rejecting genuine contradictions.
        $duplicateKey = ConvertTo-Json -InputObject ([ordered]@{
            slotId = $item.slotId
            status = $item.status
            value  = $item.value
            quote  = $item.quote
        }) -Compress -Depth 5

        if (-not $seenItems.Add($duplicateKey)) {
            $duplicateCount++
        }
    }

    if ($duplicateCount -gt 0) {
    throw "Found $duplicateCount duplicate extraction item(s)."
}

    Write-Host "PASS: Valid JSON structure."
    Write-Host "PASS: All evidence quotes exist in the original request."
    Write-Host "PASS: No identical duplicate entries."
    Write-Host "Items returned: $($parsed.items.Count)"
}
catch {
    Write-Host "FAIL: Invalid JSON structure."
    Write-Host $_.Exception.Message
}

    Write-Host "`n--- MODEL ---"
    $response.model

    Write-Host "`n--- FINISH REASON ---"
    $response.choices[0].finish_reason

    Write-Host "`n--- OUTPUT ---"
    $response.choices[0].message.content

    Write-Host "`n--- TOKEN USAGE ---"
    $response.usage | Format-List
}
catch {
    Write-Host "`nAPI request failed:"
    Write-Host $_.Exception.Message
    if ($_.ErrorDetails.Message) {
        Write-Host $_.ErrorDetails.Message
    }
}
finally {
    $apiKey = $null
    $secureKey = $null
    $body = $null
    $sampleRequest = $null
    $systemPrompt = $null
    $schema = $null
}
