import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectionRequest} from './policy';
import {validWebhookSecret} from './index';
test('selection requests do not reach the model',()=>{for(const text of ['Что крепче?','Посоветуй жидкость','Какую лучше выбрать?','Хочу купить вейп','recommend a vape'])assert.equal(selectionRequest(text),true,text);});
test('neutral factual questions can reach the assistant',()=>{for(const text of ['Где находится магазин?','Что означает мг/мл?','Какие риски у никотина?'])assert.equal(selectionRequest(text),false,text);});
test('webhook requires exact nonempty secret',async()=>{assert.equal(await validWebhookSecret('example-test','example-test'),true);assert.equal(await validWebhookSecret('wrong','example-test'),false);assert.equal(await validWebhookSecret('',''),false);});
