const config = {
  branches: ['main'],
  plugins: [
    '@semantic-release/commit-analyzer',
    '@semantic-release/release-notes-generator',
    '@semantic-release/changelog',
    '@semantic-release/github',
    [
      '@semantic-release/git',
      // biome-ignore lint/suspicious/noTemplateCurlyInString: semantic-release interpolates this, not JavaScript.
      { assets: ['CHANGELOG.md'], message: 'chore(release): ${nextRelease.version}' },
    ],
  ],
};

export default config;
