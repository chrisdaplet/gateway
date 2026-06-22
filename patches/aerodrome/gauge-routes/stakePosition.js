"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stakePositionRoute = void 0;
const ethers_1 = require("ethers");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const schemas_1 = require("../schemas");
const stakePositionRoute = async (fastify) => {
    fastify.post('/stake-position', {
        schema: {
            description: 'Stake an LP NFT position in a gauge to earn AERO emissions. The position must be owned by the wallet.',
            tags: ['/connector/aerodrome'],
            body: schemas_1.AerodromeStakePositionRequest,
            response: {
                200: schemas_1.AerodromeGaugeTxResponse,
            },
        },
    }, async (request) => {
        try {
            const { network, positionAddress, poolAddress, gaugeAddress: directGaugeAddress } = request.body;
            const walletAddress = request.headers['x-wallet-address'];
            if (!walletAddress) {
                throw error_handler_1.httpErrors.badRequest('Wallet address required in x-wallet-address header');
            }
            const aerodrome = await aerodrome_1.Aerodrome.getInstance(network);
            let gaugeAddress = directGaugeAddress;
            if (!gaugeAddress) {
                if (!poolAddress) {
                    const position = await aerodrome.getPositionByTokenId(ethers_1.BigNumber.from(positionAddress));
                    if (!position) {
                        throw error_handler_1.httpErrors.notFound(`Position ${positionAddress} not found or has no liquidity`);
                    }
                    const poolAddr = await aerodrome.getPoolAddress(position.token0, position.token1, position.tickSpacing);
                    if (poolAddr === ethers_1.ethers.constants.AddressZero) {
                        throw error_handler_1.httpErrors.notFound('Could not find pool for this position');
                    }
                    gaugeAddress = await aerodrome.getGaugeForPool(poolAddr);
                }
                else {
                    gaugeAddress = await aerodrome.getGaugeForPool(poolAddress);
                }
            }
            if (!gaugeAddress || gaugeAddress === ethers_1.ethers.constants.AddressZero) {
                throw error_handler_1.httpErrors.notFound('No gauge found for this pool');
            }
            const isAlive = await aerodrome.isGaugeAlive(gaugeAddress);
            if (!isAlive) {
                throw error_handler_1.httpErrors.badRequest('Gauge is not active for emissions');
            }
            const wallet = await aerodrome.getWallet(walletAddress);
            const tokenId = ethers_1.BigNumber.from(positionAddress);
            const tx = await aerodrome.stakePosition(wallet, gaugeAddress, tokenId);
            await tx.wait();
            return {
                success: true,
                txHash: tx.hash,
                message: `Position ${positionAddress} staked in gauge ${gaugeAddress}`,
            };
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError(`Failed to stake position: ${e.message}`);
        }
    });
};
exports.stakePositionRoute = stakePositionRoute;
exports.default = exports.stakePositionRoute;
//# sourceMappingURL=stakePosition.js.map