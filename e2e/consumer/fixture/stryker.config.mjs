import { createStrykerConfig } from '@joaoffnascimento/ts-toolchain/stryker';

export default createStrykerConfig(['apps/server/src/domain/**/*.ts']);
