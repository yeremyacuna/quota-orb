'use strict';

function launchMode(argv = [])
{
  return argv.includes('--hidden') ? 'hidden' : 'dashboard';
}
module.exports = {
  launchMode
};
