# Environment Configuration

This project uses environment variables to configure API endpoints for different deployment environments.

## Environment Variables

### `VITE_API_BASE_URL`
The base URL for the backend API.

- **Development**: `http://localhost:4000/api`
- **Production**: `https://backend-booking-app-production.up.railway.app/api`

## Local Development

1. Copy `.env.example` to `.env` (if it doesn't exist)
2. Set `VITE_API_BASE_URL=http://localhost:4000/api`
3. Start your local backend server
4. Run `npm run dev`

## Netlify Deployment

### Option 1: Using Netlify Environment Variables (Recommended)
1. Go to your Netlify site dashboard
2. Navigate to Site Settings > Environment Variables
3. Add the following variable:
   - **Key**: `VITE_API_BASE_URL`
   - **Value**: `https://backend-booking-app-production.up.railway.app/api`

### Option 2: Using .env.production file
The `.env.production` file is included for reference, but Netlify environment variables take precedence.

## Important Notes

- All Vite environment variables must be prefixed with `VITE_` to be accessible in the frontend
- Environment variables set in Netlify dashboard override local `.env` files
- The API base URL should include the `/api` path but NOT a trailing slash