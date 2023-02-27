
 module.exports = {
  apps: [
    {
      name: 'cikaslot',
      exec_mode: 'cluster',
      instances: 'max',
      script: 'npm',
      args: 'start'
    }
  ]
}
