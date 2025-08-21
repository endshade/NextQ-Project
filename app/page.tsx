"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Loader2, FolderOpen, FileText } from "lucide-react"

export default function DriveOrganizerPage() {
  const [categories, setCategories] = useState<string[]>([])
  const [newCategory, setNewCategory] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [openaiKey, setOpenaiKey] = useState("")
  const [isConnected, setIsConnected] = useState(false)
  const [files, setFiles] = useState<any[]>([])

  const addCategory = () => {
    if (newCategory.trim() && !categories.includes(newCategory.trim())) {
      setCategories([...categories, newCategory.trim()])
      setNewCategory("")
    }
  }

  const removeCategory = (category: string) => {
    setCategories(categories.filter((c) => c !== category))
  }

  const connectGoogleDrive = async () => {
    try {
      const response = await fetch("/api/auth/google")
      const { authUrl } = await response.json()
      window.location.href = authUrl
    } catch (error) {
      alert("Error connecting to Google Drive")
    }
  }

  const fetchFiles = async () => {
    try {
      const response = await fetch("/api/drive/files")
      if (!response.ok) {
        if (response.status === 401) {
          alert("Authorization expired. Please reconnect to Google Drive.")
          setIsConnected(false)
          return
        }
        throw new Error(`HTTP ${response.status}`)
      }
      const data = await response.json()
      setFiles(data.files || [])
      setIsConnected(true)
    } catch (error) {
      console.log("[v0] Error fetching files:", error)
      alert("Error fetching files. Please reconnect to Google Drive.")
      setIsConnected(false)
    }
  }

  const organizeFiles = async () => {
    if (!openaiKey || categories.length === 0 || !isConnected) return

    setIsProcessing(true)
    try {
      const response = await fetch("/api/organize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories, openaiKey }),
      })
      const result = await response.json()
      alert(`Organized ${result.processed} files`)
      fetchFiles()
    } catch (error) {
      alert("Error organizing files")
    }
    setIsProcessing(false)
  }

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    if (urlParams.get("error") === "auth_failed") {
      alert("Google Drive authorization failed. Please check your API credentials.")
    }

    // Check if already connected by trying to fetch files
    checkConnection()
  }, [])

  const checkConnection = async () => {
    try {
      const response = await fetch("/api/drive/files")
      if (response.ok) {
        const data = await response.json()
        setFiles(data.files || [])
        setIsConnected(true)
      }
    } catch (error) {
      console.log("[v0] Not connected to Google Drive yet")
    }
  }

  return (
    <div className="min-h-screen p-8 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Drive Organizer</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Setup</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>OpenAI API Key {!openaiKey && <span className="text-red-500">*Required</span>}</Label>
            <Input
              type="password"
              value={openaiKey}
              onChange={(e) => setOpenaiKey(e.target.value)}
              placeholder="sk-..."
            />
          </div>
          <div>
            <Label>Google Drive {!isConnected && <span className="text-red-500">*Required</span>}</Label>
            <div className="flex gap-2 mt-2">
              {!isConnected ? (
                <Button onClick={connectGoogleDrive} variant="outline">
                  <FolderOpen className="mr-2 h-4 w-4" />
                  Connect Google Drive
                </Button>
              ) : (
                <Button onClick={fetchFiles} variant="outline">
                  <FileText className="mr-2 h-4 w-4" />
                  Refresh Files ({files.length})
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Categories {categories.length === 0 && <span className="text-red-500">*Required</span>}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="Add category"
              onKeyPress={(e) => e.key === "Enter" && addCategory()}
            />
            <Button onClick={addCategory}>Add</Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <Badge
                key={category}
                variant="secondary"
                className="cursor-pointer"
                onClick={() => removeCategory(category)}
              >
                {category} ×
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="mb-4 text-sm text-gray-600">
        Status: OpenAI Key {openaiKey ? "✓" : "✗"} | Categories {categories.length > 0 ? "✓" : "✗"} | Google Drive{" "}
        {isConnected ? "✓" : "✗"}
      </div>

      <Button
        onClick={organizeFiles}
        disabled={!openaiKey || categories.length === 0 || isProcessing || !isConnected}
        className="w-full"
        size="lg"
      >
        {isProcessing ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Organizing...
          </>
        ) : (
          "Organize Files"
        )}
      </Button>
    </div>
  )
}
