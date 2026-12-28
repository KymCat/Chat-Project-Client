module.exports = {
  packagerConfig: {
    asar: true,
    ignore: [/^\/(?:dist|out)(?:\/|$)/, /\.env(?:\.|$)/, /\.npmrc$/],
  },
  makers: [
    {
      name: "@electron-forge/maker-squirrel",
      config: {
        authors: "KymCat",
        description: "Veritas Network Desktop App",
        setupExe: "VeritasSetup.exe",
      },
    },
  ],
};