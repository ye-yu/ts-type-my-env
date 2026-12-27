# type-my-env

Autocomplete your environment variables! This utility file is a great tool
to enhance your .env integration with your project.

Usage example:
```bash
npx type-my-env
```

This will generate a `type-my-env.d.ts` file in the `types` directory. To enable autocomplete
from the new type definitions, add the file `./typestype-my-env.d.ts` to the `files` compiler options
in your `tsconfig.json` file.

Sample `.env`:

```bash
APP_NAME=nodejs
# Set to dev or debug for local envinroment
APP_ENV=prod
# The app key for authentication token generation
# You can also comment on multiple line.
APP_KEY=base64:FSTR8I8jRoTdBaEIDRSd5xKbGKibzOAYUKH8tKmr4o4= # is also accept inline, but this will not appear in the JSDoc
APP_DEBUG=true
APP_URL=http://localhost:3200/
```

The `type-my-env.d.ts` will contain:

```ts
declare namespace NodeJS {
  interface ProcessEnv {
    /**
     * Can be used to change the default timezone at runtime
     */
    TZ?: string;

    APP_NAME?: string;

    /**
     * Set to dev or debug for local envinroment
     *
     * The infered type is string.
     */
    APP_ENV?: string;

    /**
     * The app key for authentication token generation
     * You can also comment on multiple line.
     *
     * The infered type is string.
     */
    APP_KEY?: string; // is also accept inline, but this will not appear in the JSDoc

    APP_DEBUG?: string;

    APP_URL?: string;
  }
}
```

Environment names that aren't valid TypeScript identifiers are emitted as quoted keys. For example, `keys.key` becomes `"keys.key"?: string;`.

Now, whenever you type your `process.env.` in your code editor, you will benefit
from the typings autocomplete!

![autocomplete](https://imgur.com/jxR2XrI.png)

# More CLI Options

## -r | --reverse

This option will generate the .env based on the declaration file instead. This will overwrite the original `.env` file, so make sure you made a backup (since you are not supposed to version control your .env file anyway)!

## -c | --create ENV_NAME

This will create a variable to your `.env` file, and then update the type declaration file.

# Build and publish

Build the TypeScript CLI before publishing:

```bash
npm run build
npm publish
```

Only the compiled `dist` output, this README, and the license are included in the published package.