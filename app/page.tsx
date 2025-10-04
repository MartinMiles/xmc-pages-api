"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { fetchPageLayout, savePageLayout } from "./actions"

function decodeJWT(token: string) {
  try {
    const parts = token.split(".")
    if (parts.length !== 3) return null

    const payload = parts[1]
    const decoded = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")))
    return decoded
  } catch (err) {
    console.error("[v0] Failed to decode JWT:", err)
    return null
  }
}

export default function SitecoreApiTool() {
  const [environmentName, setEnvironmentName] = useState("ContentSDK")
  const [clientId, setClientId] = useState("S3auOtpgStaWF1bmvjPZ5a5ugY0p2mvP")
  const [clientSecret, setClientSecret] = useState("M-jmvgXZAfgkkrsiEtyve5z8wYLg_rgLuDeJjNjvK-aQLK4REFoQH_CT2BYoehk7")
  const [pageId, setPageId] = useState("F872940A-3679-4B6F-889B-7D60C339B92E")
  const [site, setSite] = useState("{6D238B70-0560-404C-AE4C-68E658B407B1}")
  const [language, setLanguage] = useState("en-US")
  const [additionalParams, setAdditionalParams] = useState("")

  const [jwt, setJwt] = useState<string>("")
  const [jwtClaims, setJwtClaims] = useState<any>(null)
  const [fullResponse, setFullResponse] = useState<string>("")
  const [sharedLayout, setSharedLayout] = useState<string>("")
  const [finalLayout, setFinalLayout] = useState<string>("")
  const [originalLayout, setOriginalLayout] = useState<string>("")
  const [pageData, setPageData] = useState<any>(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>("")
  const [saveError, setSaveError] = useState<string>("")
  const [success, setSuccess] = useState<string>("")

  const handleStart = async () => {
    setLoading(true)
    setError("")
    setSuccess("")
    setSaveError("")
    setFullResponse("")
    setSharedLayout("")
    setFinalLayout("")
    setOriginalLayout("")
    setJwtClaims(null)

    try {
      const result = await fetchPageLayout(
        environmentName,
        clientId,
        clientSecret,
        pageId,
        site,
        language,
        additionalParams,
      )

      if (!result.success) {
        setError(result.error || "Failed to fetch page layout")
        return
      }

      if (result.data) {
        setJwt(result.data.jwt)
        const claims = decodeJWT(result.data.jwt)
        setJwtClaims(claims)
        setPageData(result.data.pageData)
        setFullResponse(result.data.fullResponse)
        setSharedLayout(result.data.sharedLayout)
        setFinalLayout(result.data.formattedLayout)
        setOriginalLayout(result.data.originalLayout)
        setSuccess("Page layout loaded successfully!")
      }
    } catch (err) {
      console.error("[v0] Error in handleStart:", err)
      setError(err instanceof Error ? err.message : "An unknown error occurred")
    } finally {
      setLoading(false)
    }
  }

  const handleSaveChanges = async () => {
    setLoading(true)
    setSaveError("")
    setSuccess("")

    try {
      const result = await savePageLayout(
        environmentName,
        pageId,
        jwt,
        finalLayout,
        originalLayout,
        pageData,
        site,
        language,
      )

      if (!result.success) {
        setSaveError(result.error || "Failed to save layout")
        return
      }

      setSuccess("Layout saved successfully!")
    } catch (err) {
      console.error("[v0] Error in handleSaveChanges:", err)
      setSaveError(err instanceof Error ? err.message : "An unknown error occurred while saving")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Sitecore XM Cloud API Tool</CardTitle>
            <CardDescription>Test and modify page layouts using the Sitecore XM Cloud API</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="environment">Environment Name</Label>
                <Input id="environment" value={environmentName} onChange={(e) => setEnvironmentName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pageId">Page ID (GUID)</Label>
                <Input id="pageId" value={pageId} onChange={(e) => setPageId(e.target.value)} />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="site">Site</Label>
                <Input id="site" value={site} onChange={(e) => setSite(e.target.value)} placeholder="my-site" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Input
                  id="language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  placeholder="en-US"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="clientId">Client ID</Label>
              <Input id="clientId" value={clientId} onChange={(e) => setClientId(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="clientSecret">Client Secret</Label>
              <Input
                id="clientSecret"
                type="password"
                value={clientSecret}
                onChange={(e) => setClientSecret(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="additionalParams">Additional Query Parameters (optional)</Label>
              <Input
                id="additionalParams"
                placeholder="&version=2&includeMetadata=true"
                value={additionalParams}
                onChange={(e) => setAdditionalParams(e.target.value)}
              />
            </div>

            <Button onClick={handleStart} disabled={loading} className="w-full">
              {loading && !finalLayout ? "Loading..." : "Start"}
            </Button>

            {error && (
              <Card className="border-red-200 bg-red-50">
                <CardHeader>
                  <CardTitle className="text-red-900">Error Details</CardTitle>
                  <CardDescription className="text-red-700">
                    Complete diagnostic information about the failed request
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <Alert variant="destructive">
                      <AlertTitle>Request Failed</AlertTitle>
                      <AlertDescription>See detailed information below</AlertDescription>
                    </Alert>
                    <div className="rounded-lg bg-white p-4">
                      <pre className="max-h-[600px] overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-red-900">
                        {error}
                      </pre>
                    </div>
                    <div className="text-xs text-red-800">
                      <p className="font-semibold">Troubleshooting Tips:</p>
                      <ul className="ml-4 mt-2 list-disc space-y-1">
                        <li>Check the error status code and message above</li>
                        <li>Verify the request URL and parameters are correct</li>
                        <li>Ensure your client credentials have the necessary permissions</li>
                        <li>Review the API response body for specific validation errors</li>
                        <li>Check the browser console for additional debug logs</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {success && (
              <Alert>
                <AlertDescription>{success}</AlertDescription>
              </Alert>
            )}

            {jwt && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="jwt">JWT Token (obtained from OAuth)</Label>
                  <Textarea id="jwt" value={jwt} readOnly className="min-h-[120px] font-mono text-xs" />
                  <p className="text-xs text-muted-foreground">
                    This token is used to authenticate API requests. It expires in ~24 hours.
                  </p>
                </div>

                {jwtClaims && (
                  <Card className="border-blue-200 bg-blue-50">
                    <CardHeader>
                      <CardTitle className="text-sm text-blue-900">JWT Token Claims</CardTitle>
                      <CardDescription className="text-blue-700">
                        Decoded token information - check permissions and scopes
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <pre className="overflow-auto rounded bg-white p-3 text-xs text-blue-900">
                        {JSON.stringify(jwtClaims, null, 2)}
                      </pre>
                      <div className="mt-3 space-y-1 text-xs text-blue-800">
                        <p>
                          <strong>Issuer:</strong> {jwtClaims.iss || "N/A"}
                        </p>
                        <p>
                          <strong>Subject:</strong> {jwtClaims.sub || "N/A"}
                        </p>
                        <p>
                          <strong>Audience:</strong> {jwtClaims.aud || "N/A"}
                        </p>
                        {jwtClaims.scope && (
                          <p>
                            <strong>Scopes:</strong> {jwtClaims.scope}
                          </p>
                        )}
                        {jwtClaims.permissions && (
                          <p>
                            <strong>Permissions:</strong>{" "}
                            {Array.isArray(jwtClaims.permissions)
                              ? jwtClaims.permissions.join(", ")
                              : jwtClaims.permissions}
                          </p>
                        )}
                        {jwtClaims.exp && (
                          <p>
                            <strong>Expires:</strong> {new Date(jwtClaims.exp * 1000).toLocaleString()}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {fullResponse && (
          <Card>
            <CardHeader>
              <CardTitle>1. Full API Response</CardTitle>
              <CardDescription>Complete response from the retrieve page API call (Step 2)</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea value={fullResponse} readOnly className="min-h-[500px] font-mono text-xs" />
            </CardContent>
          </Card>
        )}

        {sharedLayout && (
          <Card>
            <CardHeader>
              <CardTitle>2. Shared Layout</CardTitle>
              <CardDescription>The sharedLayout field from the API response</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea value={sharedLayout} readOnly className="min-h-[500px] font-mono text-xs" />
            </CardContent>
          </Card>
        )}

        {finalLayout && (
          <Card>
            <CardHeader>
              <CardTitle>3. Final Layout (Editable)</CardTitle>
              <CardDescription>Edit the JSON layout below and click Save Changes to update</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                value={finalLayout}
                onChange={(e) => setFinalLayout(e.target.value)}
                className="min-h-[500px] font-mono text-xs"
              />
              <Button onClick={handleSaveChanges} disabled={loading} className="w-full">
                {loading ? "Saving..." : "Save Changes"}
              </Button>

              {success && !saveError && (
                <Alert className="border-green-200 bg-green-50">
                  <AlertTitle className="text-green-900">Success</AlertTitle>
                  <AlertDescription className="text-green-800">{success}</AlertDescription>
                </Alert>
              )}

              {saveError && (
                <Card className="border-red-200 bg-red-50">
                  <CardHeader>
                    <CardTitle className="text-red-900">Save Error - Full Diagnostic Information</CardTitle>
                    <CardDescription className="text-red-700">
                      Complete exception details from the save page layout request
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <Alert variant="destructive">
                        <AlertTitle>Save Request Failed</AlertTitle>
                        <AlertDescription>Review the detailed error information below</AlertDescription>
                      </Alert>
                      <div className="rounded-lg bg-white p-4">
                        <pre className="max-h-[600px] overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-red-900">
                          {saveError}
                        </pre>
                      </div>
                      <div className="rounded-lg border border-red-300 bg-red-100 p-4 text-xs text-red-900">
                        <p className="mb-2 font-semibold">Common Save Issues:</p>
                        <ul className="ml-4 list-disc space-y-1">
                          <li>
                            <strong>400 Bad Request:</strong> Check if required fields are missing or invalid JSON
                            format
                          </li>
                          <li>
                            <strong>401 Unauthorized:</strong> JWT token may have expired or lacks permissions
                          </li>
                          <li>
                            <strong>Fields Parameter:</strong> The API may require specific field data structure
                          </li>
                          <li>
                            <strong>Validation Errors:</strong> Review the errors object in the response for specific
                            field issues
                          </li>
                        </ul>
                      </div>
                      <div className="text-xs text-red-800">
                        <p className="font-semibold">Debug Steps:</p>
                        <ol className="ml-4 mt-2 list-decimal space-y-1">
                          <li>Check the HTTP status code and error message above</li>
                          <li>Verify the request URL includes all required query parameters</li>
                          <li>Ensure the JWT token is still valid (check expiration time)</li>
                          <li>Review the request body structure in the error details</li>
                          <li>Check browser console (F12) for additional server logs</li>
                          <li>Verify your client credentials have write permissions for this environment</li>
                        </ol>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
