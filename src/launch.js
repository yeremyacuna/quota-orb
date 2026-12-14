'use strict';

function launchMode(argv = [])
{
  if (argv.includes('--hidden'))
    return 'hidden';
  else
    return 'dashboard';
}

module.exports = {
  launchMode
};
