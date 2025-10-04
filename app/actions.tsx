"use server"

interface TokenResponse {
  access_token: string
  token_type: string
  expires_in: number
}

interface FetchPageResult {
  success: boolean
  error?: string
  data?: {
    jwt: string
    pageData: any
    fullResponse: string
    sharedLayout: string
    formattedLayout: string
    originalLayout: string
  }
}

interface SavePageResult {
  success: boolean
  error?: string
}

export async function fetchPageLayout(
  environmentName: string,
  clientId: string,
  clientSecret: string,
  pageId: string,
  site: string,
  language: string,
  additionalParams: string,
): Promise<FetchPageResult> {
  try {
    // Step 1: Get JWT token
    console.log("[v0] Server: Starting OAuth token request...")
    console.log("[v0] Server: Auth URL:", "https://auth.sitecorecloud.io/oauth/token")
    console.log("[v0] Server: Client ID:", clientId)

    const tokenResponse = await fetch("https://auth.sitecorecloud.io/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "client_credentials",
        audience: "https://api.sitecorecloud.io",
      }),
    })

    console.log("[v0] Server: Token response status:", tokenResponse.status, tokenResponse.statusText)

    if (!tokenResponse.ok) {
      const errorBody = await tokenResponse.text()
      console.error("[v0] Server: Token request failed. Response body:", errorBody)
      return {
        success: false,
        error: `Step 1 Failed - OAuth Authentication:\nStatus: ${tokenResponse.status} ${tokenResponse.statusText}\nDetails: ${errorBody}`,
      }
    }

    const tokenData: TokenResponse = await tokenResponse.json()
    console.log("[v0] Server: Token received successfully")
    const accessToken = tokenData.access_token
    console.log("[v0] Server: Token type:", tokenData.token_type)
    console.log("[v0] Server: Token expires in:", tokenData.expires_in, "seconds")
    console.log("[v0] Server: Token length:", accessToken.length, "characters")
    console.log(
      "[v0] Server: Token preview:",
      accessToken.substring(0, 20) + "..." + accessToken.substring(accessToken.length - 20),
    )

    // Step 2: Get page data
    const pageUrl = `https://xmapps-api.sitecorecloud.io/api/v1/pages/${pageId}?environmentId=${environmentName}&site=${encodeURIComponent(site)}&language=${encodeURIComponent(language)}${additionalParams}`
    console.log("[v0] Server: Fetching page data...")
    console.log("[v0] Server: Page URL:", pageUrl)
    console.log("[v0] Server: Authorization header:", `Bearer ${accessToken.substring(0, 20)}...`)

    const pageResponse = await fetch(pageUrl, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })

    console.log("[v0] Server: Page response status:", pageResponse.status, pageResponse.statusText)

    if (!pageResponse.ok) {
      const errorBody = await pageResponse.text()
      console.error("[v0] Server: Page request failed. Response body:", errorBody)
      return {
        success: false,
        error: `Step 2 Failed - Fetch Page Data:\nStatus: ${pageResponse.status} ${pageResponse.statusText}\nURL: ${pageUrl}\nToken length: ${accessToken.length} chars\nToken type: ${tokenData.token_type}\nDetails: ${errorBody}\n\nPossible causes:\n- Client credentials may not have permission to access this page/environment\n- The page ID, site, or language may be incorrect\n- The environment ID may not match your client credentials`,
      }
    }

    const pageData = await pageResponse.json()
    console.log("[v0] Server: Page data received successfully")

    // Step 3: Extract and parse finalLayout
    if (!pageData.finalLayout) {
      return {
        success: false,
        error: "Step 3 Failed - Parse Layout:\nNo finalLayout field found in the response",
      }
    }

    console.log("[v0] Server: Parsing finalLayout...")
    let parsedLayout
    try {
      // The finalLayout is a JSON string that needs to be parsed
      parsedLayout = JSON.parse(pageData.finalLayout)
      console.log("[v0] Server: finalLayout parsed successfully")
    } catch (parseError) {
      console.error("[v0] Server: Failed to parse finalLayout:", parseError)
      return {
        success: false,
        error: `Step 3 Failed - Parse Layout:\nFailed to parse finalLayout JSON\nError: ${parseError instanceof Error ? parseError.message : "Unknown error"}`,
      }
    }

    // Format the parsed layout for display
    const formattedLayout = JSON.stringify(parsedLayout, null, 2)

    let sharedLayout = ""
    if (pageData.sharedLayout) {
      try {
        const parsedShared = JSON.parse(pageData.sharedLayout)
        sharedLayout = JSON.stringify(parsedShared, null, 2)
      } catch {
        sharedLayout = pageData.sharedLayout
      }
    }

    const fullResponse = JSON.stringify(pageData, null, 2)

    return {
      success: true,
      data: {
        jwt: accessToken,
        pageData,
        fullResponse,
        sharedLayout,
        formattedLayout,
        originalLayout: pageData.finalLayout,
      },
    }
  } catch (error) {
    console.error("[v0] Server: Unexpected error in fetchPageLayout:", error)
    return {
      success: false,
      error: `Unexpected Error:\n${error instanceof Error ? error.message : "Unknown error occurred"}`,
    }
  }
}

export async function savePageLayout(
  environmentName: string,
  pageId: string,
  jwt: string,
  modifiedLayout: string,
  originalLayout: string,
  pageData: any,
  site: string,
  language: string,
): Promise<SavePageResult> {
  try {
    console.log("[v0] Server: Starting save layout request...")

    // Parse the modified layout to validate it's valid JSON
    let parsedModifiedLayout
    try {
      parsedModifiedLayout = JSON.parse(modifiedLayout)
      console.log("[v0] Server: Modified layout is valid JSON")
    } catch (parseError) {
      console.error("[v0] Server: Invalid JSON in modified layout:", parseError)
      return {
        success: false,
        error: `Invalid JSON in Modified Layout:\n${parseError instanceof Error ? parseError.message : "The modified layout is not valid JSON"}`,
      }
    }

    // The layout body should be the JSON string (not parsed object)
    const layoutBody = JSON.stringify(parsedModifiedLayout)

    // Extract pageVersion and revision from pageData
    const pageVersion = pageData.pageVersion || 1
    const revision = pageData.revision || ""

    console.log("[v0] Server: Page version:", pageVersion)
    console.log("[v0] Server: Revision:", revision)

    const requestBody = {
      layout: {
        kind: "Final",
        body: layoutBody,
      },
      originalLayout: {
        kind: "Final",
        body: originalLayout, // Use the original layout string we stored
      },
      language: language,
      site: site,
      pageVersion: pageVersion,
      revision: revision,
    }

    const saveUrl = `https://xmapps-api.sitecorecloud.io/api/v1/pages/${pageId}/layout?environmentId=${environmentName}&language=${encodeURIComponent(language)}&site=${encodeURIComponent(site)}`

    console.log("[v0] Server: Save URL:", saveUrl)
    console.log("[v0] Server: Request method: POST")
    console.log("[v0] Server: Request body structure:", JSON.stringify(requestBody, null, 2).substring(0, 500))

    const saveResponse = await fetch(saveUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${jwt}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    })

    console.log("[v0] Server: Save response status:", saveResponse.status, saveResponse.statusText)

    if (!saveResponse.ok) {
      const errorBody = await saveResponse.text()
      console.error("[v0] Server: Save request failed. Response body:", errorBody)

      let formattedError = errorBody
      try {
        const errorJson = JSON.parse(errorBody)
        formattedError = JSON.stringify(errorJson, null, 2)
      } catch {
        // Keep original if not JSON
      }

      return {
        success: false,
        error:
          `Failed to Save Layout\n\n` +
          `Status: ${saveResponse.status} ${saveResponse.statusText}\n\n` +
          `URL: ${saveUrl}\n\n` +
          `Request Structure:\n${JSON.stringify(requestBody, null, 2).substring(0, 1000)}...\n\n` +
          `Error Details:\n${formattedError}\n\n` +
          `Diagnostic Info:\n` +
          `- Request body size: ${JSON.stringify(requestBody).length} chars\n` +
          `- JWT token length: ${jwt.length} chars\n` +
          `- Modified layout size: ${layoutBody.length} chars\n` +
          `- Page version: ${pageVersion}\n` +
          `- Revision: ${revision}\n` +
          `- Language: ${language}\n` +
          `- Site: ${site}`,
      }
    }

    console.log("[v0] Server: Layout saved successfully")
    return {
      success: true,
    }
  } catch (error) {
    console.error("[v0] Server: Unexpected error in savePageLayout:", error)
    return {
      success: false,
      error: `Unexpected Error\n\n${error instanceof Error ? error.message : "Unknown error occurred"}\n\nStack trace:\n${error instanceof Error ? error.stack : "N/A"}`,
    }
  }
}
