# Manual expectations before implementing the scorer

For material events A and B, sending A, B and C gives 2/3 precision and 2/2 recall. Sending only A gives 1/1 and 1/2. Sending A twice gives 1/2 and 1/2 because duplicates waste attention. Sending nothing gives undefined precision and 0/2 recall. On a quiet day sending C gives 0/1 and undefined recall. A silent quiet day has both ratios undefined.

One accepted task and one late task costing $0.03 and $0.02 give 1/2 acceptance and $0.05 per accepted task. With both late the loss is $0.05 and the ratio is undefined.
