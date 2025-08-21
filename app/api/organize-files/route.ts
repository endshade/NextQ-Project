import { type NextRequest, NextResponse } from "next/server"
import { google } from "googleapis"
import OpenAI from "openai"

interface Category {
  name: string
  description: string
}

interface OrganizeRequest {
  categories: Category[]
  apiKeys: {
    openai: string
    googleClientId: string
    googleClientSecret: string
  }
}

export async function POST(request: NextRequest) {
  try {
    const { categories, apiKeys }: OrganizeRequest = await request.json()

    // Initialize OpenAI
    const openai = new OpenAI({
      apiKey: apiKeys.openai,
    })

    // Initialize Google Drive API
    const oauth2Client = new google.auth.OAuth2(
      apiKeys.googleClientId,
      apiKeys.googleClientSecret,
      "http://localhost:3000", // This should be your redirect URI
    )

    // Note: In a real implementation, you'd need to handle OAuth flow properly
    // For now, this is a simplified version
    const drive = google.drive({ version: "v3", auth: oauth2Client })

    // Get all files from Drive
    const filesResponse = await drive.files.list({
      q: "trashed=false and mimeType!='application/vnd.google-apps.folder'",
      fields: "files(id, name, mimeType, parents)",
      pageSize: 100,
    })

    const files = filesResponse.data.files || []
    let processedFiles = 0
    const foldersCreated = new Set<string>()

    // Create category folders if they don't exist
    const categoryFolders: { [key: string]: string } = {}

    for (const category of categories) {
      // Check if folder exists
      const existingFolder = await drive.files.list({
        q: `name='${category.name}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
        fields: "files(id, name)",
      })

      let folderId: string
      if (existingFolder.data.files && existingFolder.data.files.length > 0) {
        folderId = existingFolder.data.files[0].id!
      } else {
        // Create new folder
        const folderResponse = await drive.files.create({
          requestBody: {
            name: category.name,
            mimeType: "application/vnd.google-apps.folder",
          },
        })
        folderId = folderResponse.data.id!
        foldersCreated.add(category.name)
      }

      categoryFolders[category.name] = folderId
    }

    // Process each file
    for (const file of files) {
      try {
        // Use OpenAI to categorize the file
        const categoryPrompt = `
          Analyze this file and categorize it into one of the following categories:
          ${categories.map((c) => `- ${c.name}: ${c.description || "No description"}`).join("\n")}
          
          File name: ${file.name}
          File type: ${file.mimeType}
          
          Respond with only the category name that best fits this file. If none fit well, respond with "Uncategorized".
        `

        const completion = await openai.chat.completions.create({
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: categoryPrompt }],
          max_tokens: 50,
          temperature: 0.1,
        })

        const suggestedCategory = completion.choices[0]?.message?.content?.trim()

        // Find matching category
        const matchingCategory = categories.find((c) => c.name.toLowerCase() === suggestedCategory?.toLowerCase())

        if (matchingCategory && categoryFolders[matchingCategory.name]) {
          // Move file to the appropriate folder
          await drive.files.update({
            fileId: file.id!,
            addParents: categoryFolders[matchingCategory.name],
            removeParents: file.parents?.join(","),
            fields: "id, parents",
          })

          processedFiles++
        }
      } catch (error) {
        console.error(`Error processing file ${file.name}:`, error)
        // Continue with next file
      }
    }

    return NextResponse.json({
      success: true,
      processedFiles,
      foldersCreated: foldersCreated.size,
      totalFiles: files.length,
    })
  } catch (error) {
    console.error("Organization error:", error)
    return NextResponse.json({ error: "Failed to organize files" }, { status: 500 })
  }
}
