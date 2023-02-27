 module.exports = {
  apps: [
    {
      name: 'jatievip',
      exec_mode: 'cluster',
      instances: 'max',
      script: 'npm',
      args: 'start'
    }
  ]
}
