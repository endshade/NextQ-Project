import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import OpenAI from "openai"

export async function POST(request: NextRequest) {
  const { categories, openaiKey } = await request.json()

  const cookieStore = cookies()
  const accessToken = cookieStore.get("google_access_token")?.value

  if (!accessToken) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
  }

  const openai = new OpenAI({ apiKey: openaiKey })

  const filesResponse = await fetch(
    "https://www.googleapis.com/drive/v3/files?pageSize=100&fields=files(id,name,mimeType,parents)",
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  )
  const { files } = await filesResponse.json()

  let processed = 0

  for (const file of files) {
    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "user",
            content: `Categorize "${file.name}" into one of: ${categories.join(", ")}. Reply with just the category name.`,
          },
        ],
        max_tokens: 20,
      })

      const category = completion.choices[0]?.message?.content?.trim()

      if (categories.includes(category)) {
        const folderId = await createOrGetFolder(category, accessToken)
        await moveFileToFolder(file.id, folderId, accessToken)
        processed++
      }
    } catch (error) {
      console.log("Error:", error)
    }
  }

  return NextResponse.json({ processed })
}

async function createOrGetFolder(name: string, accessToken: string) {
  const searchResponse = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=name='${name}' and mimeType='application/vnd.google-apps.folder'`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  )

  const { files } = await searchResponse.json()

  if (files.length > 0) {
    return files[0].id
  }

  const createResponse = await fetch("https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name,
      mimeType: "application/vnd.google-apps.folder",
    }),
  })

  const folder = await createResponse.json()
  return folder.id
}

async function moveFileToFolder(fileId: string, folderId: string, accessToken: string) {
  const fileResponse = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=parents`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  const fileData = await fileResponse.json()
  const previousParents = fileData.parents ? fileData.parents.join(",") : ""

  await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?addParents=${folderId}&removeParents=${previousParents}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  )
}
