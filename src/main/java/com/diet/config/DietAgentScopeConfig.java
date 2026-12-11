package com.diet.config;

import io.agentscope.core.model.Model;
import io.agentscope.core.model.OpenAIChatModel;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * AgentScope 模型配置。
 * DeepSeek 提供 OpenAI 兼容接口，这里用 OpenAIChatModel 指向其地址。
 */
@Configuration
public class DietAgentScopeConfig {

    /** DeepSeek API Key，由 application.yml 的 diet.llm.api-key 填入。 */
    @Value("${diet.llm.api-key:}")
    private String apiKey;

    /** OpenAI 兼容接口根地址。客户端会自行拼接 /v1/chat/completions。 */
    @Value("${diet.llm.base-url:https://api.deepseek.com}")
    private String baseUrl;

    /** 主模型用于推荐理由和最终应答。 */
    @Value("${diet.llm.main-model:deepseek-chat}")
    private String mainModelName;

    /** 轻量模型用于意图识别、澄清追问和评估。 */
    @Value("${diet.llm.light-model:deepseek-chat}")
    private String lightModelName;

    /**
     * 主模型 Bean。
     * RecommendResponseAgent 和 PlanResponseAgent 使用该模型。
     */
    @Bean("DietMainChatModel")
    public Model DietMainChatModel() {
        return OpenAIChatModel.builder()
                .apiKey(apiKey)
                .baseUrl(baseUrl)
                .modelName(mainModelName)
                .build();
    }

    /**
     * 轻量模型 Bean。
     * IntentAgent、ClarifyAgent 和 EvaluationJudgeAgent 使用该模型。
     */
    @Bean("DietLightChatModel")
    public Model DietLightChatModel() {
        return OpenAIChatModel.builder()
                .apiKey(apiKey)
                .baseUrl(baseUrl)
                .modelName(lightModelName)
                .build();
    }
}
