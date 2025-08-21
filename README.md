# AI Drive Organizer

An intelligent Google Drive file organizer that uses OpenAI to automatically categorize and sort your files into folders.

## Features

- **AI-Powered Categorization**: Uses OpenAI's GPT models to intelligently categorize files
- **Custom Categories**: Define your own categories with descriptions
- **Google Drive Integration**: Seamlessly connects to your Google Drive account
- **Automatic Folder Creation**: Creates folders for your categories automatically
- **Batch Processing**: Processes multiple files efficiently

## Setup Instructions

### 1. Get API Keys

**OpenAI API Key:**
1. Go to [OpenAI API Keys](https://platform.openai.com/api-keys)
2. Create a new API key
3. Copy the key (starts with `sk-`)

**Google Drive API:**
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable the Google Drive API
4. Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client IDs"
5. Set application type to "Web application"
6. Add `http://localhost:3000` to authorized redirect URIs
7. Copy the Client ID and Client Secret

### 2. Configure the Application

1. Enter your API keys in the configuration section
2. Connect your Google Drive account
3. Define categories for your files
4. Start the organization process

### 3. Usage Tips

- **Category Names**: Use clear, descriptive names like "Work Documents", "Personal Photos", "Invoices"
- **Descriptions**: Add descriptions to help the AI understand what belongs in each category
- **File Types**: The AI considers both file names and file types when categorizing
- **Review**: Always review the organized files to ensure accuracy

## Important Notes

- This is a basic implementation for demonstration purposes
- In production, you'd need proper OAuth flow implementation
- Consider rate limits for both OpenAI and Google Drive APIs
- Always backup your files before running organization
- The AI categorization is not 100% accurate - review results

## Development

\`\`\`bash
npm install
npm run dev
\`\`\`

Open [http://localhost:3000](http://localhost:3000) to view the application.
