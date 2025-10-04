# Booking App

A modern, secure, and performant React booking application for barber services.

## 🚀 Features

- **Barber Selection**: Choose from available barbers
- **Service Selection**: Multiple service selection with detailed information
- **Date & Time Booking**: Interactive calendar with time slots
- **Confirmation**: Secure form validation and booking confirmation

## 🛡️ Security Features

- **Input Validation**: Comprehensive client-side validation with sanitization
- **XSS Protection**: Input sanitization to prevent cross-site scripting
- **Secure Storage**: Protected session storage with validation
- **Content Security Policy**: Ready for CSP implementation
- **Error Boundaries**: Graceful error handling and recovery

## ⚡ Performance Optimizations

- **Code Splitting**: Lazy-loaded components for faster initial load
- **Memoization**: React.memo and useMemo for preventing unnecessary re-renders
- **Bundle Optimization**: Vendor and feature-based chunk splitting
- **Error Boundaries**: Prevents entire app crashes
- **Loading States**: Smooth user experience with loading indicators

## 🏗️ Architecture

```
src/
├── Components/           # React components
│   ├── BarberSelection.jsx
│   ├── ServiceSelection.jsx
│   ├── CalendarPage.jsx
│   ├── ConformationPage.jsx
│   ├── ErrorBoundary.jsx
│   └── LoadingSpinner.jsx
├── utils/               # Utility functions
│   ├── secureStorage.js # Secure storage operations
│   └── validation.js    # Input validation & sanitization
├── hooks/               # Custom React hooks
│   └── performance.js   # Performance optimization hooks
├── config/              # Configuration files
│   └── security.js      # Security configuration
└── assets/              # Static assets
```

## 🔧 Installation & Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd booking-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run development server**
   ```bash
   npm run dev
   ```

4. **Build for production**
   ```bash
   npm run build
   ```

## 🛡️ Security Best Practices

### Input Validation
- All user inputs are validated and sanitized
- Email format validation
- Phone number format validation
- Name validation (letters, spaces, hyphens, apostrophes only)

### XSS Prevention
- HTML tags and JavaScript protocols are stripped from inputs
- Event handlers are removed from user input

### Secure Storage
- Session storage operations are wrapped with error handling
- Data validation before storage
- Size limits to prevent storage abuse

### Content Security Policy
- Ready for CSP implementation
- Sample CSP configuration provided in `src/config/security.js`

## ⚡ Performance Features

### Code Splitting
- Components are lazy-loaded using React.lazy()
- Vendor libraries are split into separate chunks
- Feature-based chunking for optimal loading

### React Optimizations
- Components wrapped in React.memo to prevent unnecessary re-renders
- useCallback and useMemo hooks for expensive calculations
- Proper dependency arrays in useEffect hooks

### Bundle Optimization
- Vendor chunk separation
- Date picker and UI libraries in separate chunks
- Source maps for debugging

## 🧪 Testing & Quality

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm audit` - Security audit
- `npm audit fix` - Fix security vulnerabilities

### Linting Rules
- ESLint with React hooks plugin
- React refresh plugin for development
- Strict unused variables checking

## 🚀 Deployment

### Production Checklist

1. **Security Headers**: Implement CSP and security headers (see `src/config/security.js`)
2. **HTTPS**: Ensure all connections use HTTPS
3. **Environment Variables**: Secure API endpoints and keys
4. **Audit**: Run `npm audit` before deployment
5. **Bundle Analysis**: Check bundle sizes and optimization

### Recommended Server Configuration

```nginx
# Security Headers
add_header X-Content-Type-Options nosniff;
add_header X-Frame-Options DENY;
add_header X-XSS-Protection "1; mode=block";
add_header Referrer-Policy "strict-origin-when-cross-origin";

# Gzip Compression
gzip on;
gzip_types text/css application/javascript application/json;

# Caching
location /assets/ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

## 📱 Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 🤝 Contributing

1. Follow the existing code style
2. Write secure, validated code
3. Add performance optimizations where possible
4. Test all user interactions
5. Update documentation for new features

## 📄 License

This project is licensed under the MIT License.+ Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
