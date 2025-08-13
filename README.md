# BC Groups Offline App

An offline-first Expo TypeScript app for rural BC (Bisi Committee) groups. This app helps track contributions, winners, members, and BC cycles locally using AsyncStorage.

## 🚀 Features

- **Offline Mode**: All data is stored locally using AsyncStorage
- **Dashboard**: View analytics and stats about your BC group
- **Members Management**: Add, edit, and manage group members
- **BC Events**: Track BC cycles, payments, and winners
- **Settings**: Customize app name, group name, colors, and features
- **Configurable**: App behavior can be customized through settings

## 📱 Tech Stack

- **Framework**: Expo with TypeScript
- **Navigation**: React Navigation (Bottom Tabs + Stack)
- **Storage**: AsyncStorage for offline data persistence
- **UI**: React Native components with custom styling

## 🛠️ Installation

1. Make sure you have Node.js and npm installed
2. Install Expo CLI globally (if not already installed):
   ```bash
   npm install -g @expo/cli
   ```
3. Navigate to the project directory:
   ```bash
   cd bc-groups-offline-app
   ```
4. Install dependencies:
   ```bash
   npm install
   ```

## 🏃‍♂️ Running the App

### Mobile Development (Recommended)

```bash
# Start the development server
npm start

# Or run on specific platforms
npm run android  # Android emulator/device
npm run ios      # iOS simulator (macOS only)
```

### Using Expo Go App (Easiest)

1. Install Expo Go on your mobile device from App Store/Play Store
2. Run `npm start` to start the development server
3. Scan the QR code with Expo Go app
4. The app will load on your device

### Web Development (Limited Support)

```bash
npm run web
```

**Note**: Web support may have compatibility issues with React Native components. Mobile development is recommended for the best experience.

## 📁 App Structure

```
bc-groups-offline-app/
├── screens/
│   ├── DashboardScreen.tsx    # Main dashboard with stats
│   ├── MembersScreen.tsx      # Members management
│   ├── BCEventsScreen.tsx     # BC cycles and payments
│   └── SettingsScreen.tsx     # App configuration
├── types/
│   └── index.ts               # TypeScript interfaces
├── utils/
│   └── storage.ts             # AsyncStorage utilities
├── App.tsx                    # Main app with navigation
├── app.default.json           # Default configuration
└── README.md                  # This file
```

## 📊 Data Models

### AppConfig
- `appName`: Display name of the app
- `groupName`: Name of the BC group
- `theme`: Color scheme configuration
- `features`: Feature toggles
- `about`: App description

### Member
- `id`: Unique identifier
- `name`: Full name
- `phone`: Phone number
- `joinedDate`: Date when member joined

### BCEvent
- `id`: Unique identifier
- `title`: Event title
- `startDate`: When the BC cycle started
- `status`: 'ongoing' or 'completed'
- `totalMembers`: Number of participants
- `monthlyContribution`: Amount each member contributes
- `winners`: Array of monthly winners
- `payments`: Array of member payments

## 🎯 Key Features

### Dashboard
- Total members count
- Total BC events
- Ongoing cycles
- Total contributions
- Recent winners list
- Completed cycles summary

### Members Management
- Add new members with name and phone
- Edit existing member information
- Search members by name or phone
- View join dates

### BC Events Management
- Create new BC cycles
- Track monthly payments by member
- Record monthly winners
- Mark cycles as completed
- View payment history
- Manage ongoing and completed cycles

### Settings
- Customize app name and group name
- Change theme colors (primary, secondary, background, text)
- Toggle features on/off
- Edit app description
- Clear all data (with confirmation)

## 💾 Offline Functionality

The app is designed to work completely offline:

- All data is stored locally using AsyncStorage
- No internet connection required for core functionality
- Data persists between app sessions
- Configurable through local settings

## 🎨 Customization

### Theme Colors
You can customize the app's appearance through the Settings screen:
- Primary Color: Main accent color (#4CAF50)
- Secondary Color: Secondary accent color (#FFC107)
- Background Color: App background (#F5F5F5)
- Text Color: Main text color (#212121)

### Feature Toggles
Enable or disable specific features:
- Dashboard
- Members Management
- BC Events
- Settings

## 🗄️ Data Storage

All data is stored locally using AsyncStorage with these keys:
- `app_config`: App configuration and settings
- `members`: Array of group members
- `bc_events`: Array of BC events and cycles

## 🔧 Development Notes

- The app uses React Navigation for navigation between screens
- AsyncStorage operations are wrapped in try-catch blocks for error handling
- The app includes loading states and error handling
- All screens support pull-to-refresh functionality
- The app is responsive and works on different screen sizes

## 🚨 Troubleshooting

### Common Issues

1. **Metro bundler errors**: Try clearing the cache:
   ```bash
   npx expo start --clear
   ```

2. **Package version conflicts**: Update packages to compatible versions:
   ```bash
   npx expo install --fix
   ```

3. **AsyncStorage not working**: Make sure you're testing on a device or simulator, not web

4. **Navigation issues**: Ensure all navigation dependencies are properly installed

### Web Compatibility Issues

The app is primarily designed for mobile platforms. Web support may have limitations due to React Native component compatibility. For the best experience, use:
- Expo Go app on mobile device
- iOS Simulator (macOS)
- Android Emulator

## 📱 Building for Production

### Android APK
```bash
npx expo build:android
```

### iOS IPA (requires Apple Developer account)
```bash
npx expo build:ios
```

### Expo Application Services (EAS)
```bash
npm install -g @expo/eas-cli
eas build --platform android
eas build --platform ios
```

## 🤝 Contributing

This app is designed for rural BC communities. When contributing:
1. Maintain offline-first functionality
2. Keep the UI simple and intuitive
3. Ensure data persistence and reliability
4. Test on various screen sizes
5. Follow TypeScript best practices

## 📄 License

This project is open source and available under the MIT License.

## 🆘 Support

For support or questions about this BC Groups app:
1. Check the troubleshooting section above
2. Review the Expo documentation: https://docs.expo.dev/
3. Check React Navigation docs: https://reactnavigation.org/

---

**Built for rural BC communities with ❤️**

